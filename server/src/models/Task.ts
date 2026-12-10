import mongoose, { Document, Schema, Types } from "mongoose";

export type TaskPriority = "Low" | "Medium" | "High" | "Urgent";

export interface ITask extends Document {
  title: string;
  description?: string;
  list: Types.ObjectId;
  board: Types.ObjectId;
  position: number;
  priority: TaskPriority;
  dueDate?: Date;
  labels: string[];
  assignees: Types.ObjectId[];
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const taskSchema = new Schema<ITask>(
  {
    title: {
      type: String,
      required: [true, "Task title is required"],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    list: {
      type: Schema.Types.ObjectId,
      ref: "List",
      required: true,
    },
    board: {
      type: Schema.Types.ObjectId,
      ref: "Board",
      required: true,
    },
    position: {
      type: Number,
      required: true,
      default: 0,
    },
    priority: {
      type: String,
      enum: ["Low", "Medium", "High", "Urgent"],
      default: "Medium",
    },
    dueDate: {
      type: Date,
    },
    labels: {
      type: [String],
      default: [],
    },
    assignees: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

taskSchema.index({ list: 1, position: 1 });
taskSchema.index({ board: 1 });

const Task = mongoose.model<ITask>("Task", taskSchema);
export default Task;
