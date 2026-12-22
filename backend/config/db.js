import mongoose from "mongoose";

export const connectDB = async () => {
  try {
    const connection = await mongoose.connect(process.env.MONGO_URI);
    if (connection) {
      console.log("MongoDB connected Succesfully!");
    } else {
      console.log("Error to connecting MongoDB!");
    }
  } catch (error) {
    console.error("Error connecting to MongoDB:", error);
  }
};
