# AI-Powered Mentorship Matching System

This document outlines the implementation of the AI-powered mentorship matching system in BridgeLink.

## Overview

The system uses OpenAI embeddings to match students with mentors based on their profiles, skills, interests, and other factors. The matching algorithm calculates similarity scores between student and mentor profiles to recommend the most compatible mentors.

## Components

1. **Embeddings Service** (`src/services/embeddingsService.ts`)
   - Handles generation and management of OpenAI embeddings
   - Provides functions for similarity calculations and mentor matching

2. **Firebase Cloud Function** (`functions/src/index.ts`)
   - Securely generates embeddings using OpenAI API
   - Protects API key by keeping it server-side

3. **Mentorship Service Integration** (`src/services/mentorshipService.ts`)
   - New methods for finding matching mentors and updating user embeddings

4. **UI Components** (`src/components/mentorship/AIMatchedMentors.tsx`)
   - Displays AI-matched mentors to students
   - Allows filtering by location and availability

## Setup Requirements

1. Add OpenAI API key to Firebase environment variables:
   ```
   OPENAI_API_KEY=your_openai_api_key_here
   ```

2. Deploy Firebase Cloud Functions:
   ```
   firebase deploy --only functions
   ```

## How It Works

1. When a user profile is created or updated, their profile information is used to generate an embedding vector using OpenAI's text-embedding-3-large model.

2. The embedding is stored in the user's Firestore document.

3. When a student visits the mentorship page, the system:
   - Retrieves the student's embedding (or generates one if not available)
   - Fetches mentor embeddings from Firestore
   - Calculates cosine similarity between the student and each mentor
   - Returns the top matching mentors

4. Optional filters can be applied for location and availability preferences.

## Data Structure

User documents in Firestore now include an `embedding` field that stores the vector representation of the user's profile.

## Future Improvements

- Implement periodic re-embedding to keep vectors up-to-date with profile changes
- Add more filtering options based on specific skills or interests
- Implement feedback mechanism to improve matching algorithm over time