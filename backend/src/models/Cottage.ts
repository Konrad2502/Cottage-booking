
import { Schema, model } from "mongoose";

type Cottage = {
  code: string;
  name: string;
  isActive: boolean;
};

const cottageSchema = new Schema<Cottage>(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

const CottageModel = model<Cottage>(
  "Cottage",
  cottageSchema,
);

export default CottageModel;
