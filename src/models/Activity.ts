import mongoose, { Document, Schema, Types } from "mongoose";

export interface IActivity extends Document {
  task: Types.ObjectId;
  board: Types.ObjectId;
  actor: Types.ObjectId;
  action: string;
  details: string;
  createdAt: Date;
}

const activitySchema = new Schema<IActivity>(
  {
    task: {
      type: Schema.Types.ObjectId,
      ref: "Task",
      required: true,
      index: true,
    },
    board: {
      type: Schema.Types.ObjectId,
      ref: "Board",
      required: true,
      index: true,
    },
    actor: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    action: {
      type: String,
      required: true,
      trim: true,
    },
    details: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

activitySchema.index({ task: 1, createdAt: -1 });

const Activity = mongoose.model<IActivity>("Activity", activitySchema);
export default Activity;
