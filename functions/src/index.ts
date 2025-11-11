/**
 * Import function triggers from their respective submodules:
 *
 * import {onCall} from "firebase-functions/v2/https";
 * import {onDocumentWritten} from "firebase-functions/v2/firestore";
 *
 * See a full list of supported triggers at https://firebase.google.com/docs/functions
 */

import {setGlobalOptions} from "firebase-functions";
import {onCall} from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import {OpenAI} from "openai";

// Start writing functions
// https://firebase.google.com/docs/functions/typescript

// For cost control, you can set the maximum number of containers that can be
// running at the same time. This helps mitigate the impact of unexpected
// traffic spikes by instead downgrading performance. This limit is a
// per-function limit. You can override the limit for each function using the
// `maxInstances` option in the function's options, e.g.
// `onRequest({ maxInstances: 5 }, (req, res) => { ... })`.
// NOTE: setGlobalOptions does not apply to functions using the v1 API. V1
// functions should each use functions.runWith({ maxInstances: 10 }) instead.
// In the v1 API, each function can only serve one request per container, so
// this will be the maximum concurrent request count.
setGlobalOptions({ maxInstances: 10 });

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Generate embeddings for text using OpenAI API
 * This function is called from the client to securely generate embeddings
 * without exposing the API key
 */
export const generateEmbedding = onCall(
  { maxInstances: 5 },
  async (request) => {
    try {
      // Get text from request
      const { text } = request.data;
      
      if (!text || typeof text !== "string") {
        throw new Error("Invalid input: text must be a non-empty string");
      }
      
      // Log the request (without the full text for privacy)
      logger.info("Generating embedding", {
        textLength: text.length,
        userId: request.auth?.uid || "unauthenticated",
      });
      
      // Call OpenAI API to generate embedding
      const response = await openai.embeddings.create({
        model: "text-embedding-3-large",
        input: text,
      });
      
      // Return the embedding vector
      return {
        embedding: response.data[0].embedding,
      };
    } catch (error) {
      logger.error("Error generating embedding", error);
      throw new Error("Failed to generate embedding");
    }
  }
);
