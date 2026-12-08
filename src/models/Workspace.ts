import mongoose, { Document, Schema, Types } from "mongoose";

export interface IWorkspaceMember {
  user: Types.ObjectId;
  role: "Admin" | "Member";
}

export interface IWorkspace extends Document {
  title: string;
  description: string;
  owner: Types.ObjectId;
  members: IWorkspaceMember[];
  createdAt: Date;
  updatedAt: Date;
}

const workspaceSchema = new Schema<IWorkspace>(
  {
    title: {
      type: String,
      required: [true, "Workspace title is required"],
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    members: [
      {
        user: {
          type: Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        role: {
          type: String,
          enum: ["Admin", "Member"],
          default: "Member",
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Fast lookup of every workspace a user belongs to.
workspaceSchema.index({ "members.user": 1 });

const Workspace = mongoose.model<IWorkspace>("Workspace", workspaceSchema);
export default Workspace;
