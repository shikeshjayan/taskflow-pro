import mongoose, { Document, Schema, Types } from "mongoose";

export interface IBoard extends Document {
  title: string;
  description?: string;
  workspace: Types.ObjectId;
  createdBy: Types.ObjectId;
  background?: string;
  createdAt: Date;
  updatedAt: Date;
}

const boardSchema = new Schema<IBoard>(
  {
    title: {
      type: String,
      required: [true, "Board title is required"],
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    workspace: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    background: {
      type: String,
      default: "#0079bf",
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

const Board = mongoose.model<IBoard>("Board", boardSchema);

export default Board;
