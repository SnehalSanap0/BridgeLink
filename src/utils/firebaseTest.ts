import { db } from "../firebase/config";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

export const testFirebaseConnection = async () => {
  try {
    console.log("Testing Firebase connection...");
    console.log("Firebase db instance:", db);

    // Try to create a test document
    const testRef = collection(db, "test");
    const testDoc = {
      message: "Firebase connection test",
      timestamp: serverTimestamp(),
    };

    const docRef = await addDoc(testRef, testDoc);
    console.log(
      "Firebase connection successful! Test document created with ID:",
      docRef.id
    );
    return true;
  } catch (error) {
    console.error("Firebase connection failed:", error);
    console.error("Error details:", {
      message: error instanceof Error ? error.message : "Unknown error",
      code: (error as any)?.code,
      stack: error instanceof Error ? error.stack : undefined,
    });
    return false;
  }
};
