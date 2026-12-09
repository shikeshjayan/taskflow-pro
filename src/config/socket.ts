import { Server as HttpServer } from "http";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { Server, Socket } from "socket.io";
import { findBoardByIdRepo } from "../repositories/boardRepository";
import { findWorkspaceByIdRepo } from "../repositories/workspaceRepository";
import { IWorkspace } from "../models/Workspace";
import { IList } from "../models/List";
import { ITask } from "../models/Task";
export interface SocketComment {
  _id: unknown;
  content: string;
  task: unknown;
  board: unknown;
  author: unknown;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ServerToClientEvents {
  "list:created": (payload: { list: IList }) => void;
  "list:updated": (payload: { list: IList }) => void;
  "list:reordered": (payload: { boardId: string; lists: IList[] }) => void;
  "list:deleted": (payload: { boardId: string; listId: string }) => void;
  "task:created": (payload: { task: ITask }) => void;
  "task:updated": (payload: { task: ITask }) => void;
  "task:moved": (payload: {
    task: ITask;
    sourceListId: string;
    targetListId: string;
    newPosition: number;
  }) => void;
  "task:deleted": (payload: { boardId: string; listId: string; taskId: string }) => void;
  "comment:added": (payload: { taskId: string; comment: SocketComment }) => void;
  "comment:updated": (payload: { taskId: string; comment: SocketComment }) => void;
  "comment:deleted": (payload: { taskId: string; commentId: string }) => void;
  socket_error: (payload: { message: string }) => void;
}

export interface ClientToServerEvents {
  join_board: (boardId: string) => void;
  leave_board: (boardId: string) => void;
}

export interface InterServerEvents {}

export interface SocketData {
  userId: string;
}

type TypedServer = Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>;
type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>;

let io: TypedServer | null = null;

const getMemberId = (user: unknown): string => {
  if (!user) return "";
  if (typeof user === "object" && user !== null && "_id" in (user as Record<string, unknown>)) {
    return String((user as { _id: unknown })._id);
  }
  return String(user);
};

const isMemberOfWorkspace = (workspace: IWorkspace, userId: string): boolean => {
  return workspace.members.some((member) => getMemberId(member.user as unknown) === userId);
};

const extractToken = (socket: TypedSocket): string | undefined => {
  const authToken = socket.handshake.auth?.token;
  if (typeof authToken === "string" && authToken.trim().length > 0) {
    return authToken;
  }

  const authHeader = socket.handshake.headers?.authorization;
  if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
    const token = authHeader.split(" ")[1];
    return token && token.trim().length > 0 ? token : undefined;
  }

  return undefined;
};

const registerConnectionHandlers = (socketServer: TypedServer): void => {
  socketServer.use((socket, next) => {
    try {
      const token = extractToken(socket);
      if (!token) {
        next(new Error("Authentication error"));
        return;
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { id: string };
      if (!decoded?.id || typeof decoded.id !== "string") {
        next(new Error("Authentication error"));
        return;
      }

      socket.data.userId = decoded.id;
      next();
    } catch {
      next(new Error("Authentication error"));
    }
  });

  socketServer.on("connection", (socket) => {
    socket.on("join_board", async (boardId: string) => {
      try {
        if (typeof boardId !== "string" || !mongoose.isValidObjectId(boardId)) {
          socket.emit("socket_error", { message: "Invalid board id" });
          return;
        }

        const userId = socket.data.userId;
        if (!userId) {
          socket.emit("socket_error", { message: "Authentication error" });
          return;
        }

        const board = await findBoardByIdRepo(boardId);
        if (!board) {
          socket.emit("socket_error", { message: "Board not found" });
          return;
        }

        const workspace = await findWorkspaceByIdRepo(String(board.workspace));
        if (!workspace) {
          socket.emit("socket_error", { message: "Workspace not found" });
          return;
        }

        if (!isMemberOfWorkspace(workspace, userId)) {
          socket.emit("socket_error", { message: "Not authorized to join board" });
          return;
        }

        await socket.join(`board:${boardId}`);
      } catch {
        socket.emit("socket_error", { message: "Failed to join board" });
      }
    });

    socket.on("leave_board", async (boardId: string) => {
      if (typeof boardId !== "string" || !mongoose.isValidObjectId(boardId)) {
        return;
      }
      await socket.leave(`board:${boardId}`);
    });
  });
};

export const initSocket = (httpServer: HttpServer): TypedServer => {
  if (io) {
    return io;
  }

  io = new Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || "http://localhost:5173",
      credentials: true,
    },
  });

  registerConnectionHandlers(io);
  return io;
};

export const getIO = (): TypedServer => {
  if (!io) {
    throw new Error("Socket.io has not been initialized. Call initSocket(httpServer) first.");
  }
  return io;
};

export const emitBoardEvent = <K extends keyof ServerToClientEvents>(
  boardId: string,
  event: K,
  ...args: Parameters<ServerToClientEvents[K]>
): void => {
  if (!io) {
    return;
  }

  io.to(`board:${boardId}`).emit(event, ...args);
};
