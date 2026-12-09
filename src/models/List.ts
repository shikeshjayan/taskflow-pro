import mongoose, { Document, Schema, Types } from "mongoose";

export interface IList extends Document {
  title: string;
  board: Types.ObjectId;
  position: number;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const listSchema = new Schema<IList>(
  {
    title: {
      type: String,
      required: [true, "List title is required"],
      trim: true,
    },
    board: {
      type: Schema.Types.ObjectId,
      ref: "Board",
      required: true,
      index: true,
    },
    position: {
      type: Number,
      required: true,
      default: 0,
    },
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

listSchema.index({ board: 1, position: 1 });

const List = mongoose.model<IList>("List", listSchema);
export default List;
