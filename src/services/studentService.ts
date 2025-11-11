import { db } from "../firebase/config";
import { collection, getDocs } from "firebase/firestore";
import type { Student } from "../types/student";

/* eslint-disable @typescript-eslint/no-explicit-any */

export class StudentService {
  /**
   * Fetch all students from a specific college and branch
   */
  static async getStudentsByCollegeAndBranch(
    college: string,
    branch: string
  ): Promise<Student[]> {
    try {
      const students: Student[] = [];

      // Get all batch years for this college/branch
      const studentsCollectionPath = `colleges/${college}/branches/${branch}/students`;
      const batchesSnapshot = await getDocs(
        collection(db as any, studentsCollectionPath)
      );

      // For each batch year, get all users
      for (const batchDoc of batchesSnapshot.docs) {
        const batchYear = parseInt(batchDoc.id);
        const usersCollectionPath = `${studentsCollectionPath}/${batchDoc.id}/users`;
        const usersSnapshot = await getDocs(
          collection(db as any, usersCollectionPath)
        );

        usersSnapshot.docs.forEach((userDoc) => {
          const userData = userDoc.data();

          // Convert Firestore timestamp to Date if needed
          const getDateValue = (dateField: any) => {
            if (!dateField) return new Date().toISOString();
            if (dateField.toDate && typeof dateField.toDate === "function") {
              return dateField.toDate().toISOString();
            }
            if (dateField instanceof Date) {
              return dateField.toISOString();
            }
            return new Date(dateField).toISOString();
          };

          const student: Student = {
            id: userDoc.id,
            firstName: userData.firstName || "",
            lastName: userData.lastName || "",
            email: userData.email || "",
            college: userData.college || college,
            branch: userData.branch || branch,
            batchYear: userData.batchYear || batchYear,
            rollNumber:
              userData.rollNumber ||
              `${branch.substring(0, 2).toUpperCase()}${batchYear}${String(
                Math.floor(Math.random() * 999) + 1
              ).padStart(3, "0")}`,
            phoneNumber: userData.phoneNumber || undefined,
            profilePicture: userData.profilePicture || undefined,
            isActive:
              userData.isActive !== undefined ? userData.isActive : true,
            joinedDate: getDateValue(userData.createdAt),
            lastActive: userData.lastActive
              ? getDateValue(userData.lastActive)
              : getDateValue(userData.updatedAt),
            emailVerified: userData.emailVerified ?? false,
          };

          students.push(student);
        });
      }

      // Sort students by batch year (newest first) and then by name
      return students.sort((a, b) => {
        if (a.batchYear !== b.batchYear) {
          return b.batchYear - a.batchYear;
        }
        return a.firstName.localeCompare(b.firstName);
      });
    } catch (error) {
      console.error("Error fetching students:", error);
      throw new Error("Failed to fetch students from database");
    }
  }

  /**
   * Fetch students filtered by batch year
   */
  static async getStudentsByBatch(
    college: string,
    branch: string,
    batchYear: number
  ): Promise<Student[]> {
    try {
      const students: Student[] = [];
      const usersCollectionPath = `colleges/${college}/branches/${branch}/students/${batchYear}/users`;
      const usersSnapshot = await getDocs(
        collection(db as any, usersCollectionPath)
      );

      usersSnapshot.docs.forEach((userDoc) => {
        const userData = userDoc.data();

        const getDateValue = (dateField: any) => {
          if (!dateField) return new Date().toISOString();
          if (dateField.toDate && typeof dateField.toDate === "function") {
            return dateField.toDate().toISOString();
          }
          if (dateField instanceof Date) {
            return dateField.toISOString();
          }
          return new Date(dateField).toISOString();
        };

        const student: Student = {
          id: userDoc.id,
          firstName: userData.firstName || "",
          lastName: userData.lastName || "",
          email: userData.email || "",
          college: userData.college || college,
          branch: userData.branch || branch,
          batchYear: userData.batchYear || batchYear,
          rollNumber:
            userData.rollNumber ||
            `${branch.substring(0, 2).toUpperCase()}${batchYear}${String(
              Math.floor(Math.random() * 999) + 1
            ).padStart(3, "0")}`,
          phoneNumber: userData.phoneNumber || undefined,
          profilePicture: userData.profilePicture || undefined,
          isActive: userData.isActive !== undefined ? userData.isActive : true,
          joinedDate: getDateValue(userData.createdAt),
          lastActive: userData.lastActive
            ? getDateValue(userData.lastActive)
            : getDateValue(userData.updatedAt),
          emailVerified: userData.emailVerified ?? false,
        };

        students.push(student);
      });

      return students.sort((a, b) => a.firstName.localeCompare(b.firstName));
    } catch (error) {
      console.error("Error fetching students by batch:", error);
      throw new Error("Failed to fetch students from database");
    }
  }

  /**
   * Get available batch years for a college/branch
   */
  static async getAvailableBatchYears(
    college: string,
    branch: string
  ): Promise<number[]> {
    try {
      const studentsCollectionPath = `colleges/${college}/branches/${branch}/students`;
      const batchesSnapshot = await getDocs(
        collection(db as any, studentsCollectionPath)
      );

      const batchYears = batchesSnapshot.docs.map((doc) => parseInt(doc.id));
      return batchYears.sort((a, b) => b - a); // Newest first
    } catch (error) {
      console.error("Error fetching batch years:", error);
      return [];
    }
  }

  /**
   * Get student statistics for a college/branch
   */
  static async getStudentStats(
    college: string,
    branch: string
  ): Promise<{
    totalStudents: number;
    activeStudents: number;
    batchCounts: Record<number, number>;
  }> {
    try {
      const students = await this.getStudentsByCollegeAndBranch(
        college,
        branch
      );

      const stats = {
        totalStudents: students.length,
        activeStudents: students.filter((s) => s.isActive).length,
        batchCounts: {} as Record<number, number>,
      };

      // Count students per batch
      students.forEach((student) => {
        stats.batchCounts[student.batchYear] =
          (stats.batchCounts[student.batchYear] || 0) + 1;
      });

      return stats;
    } catch (error) {
      console.error("Error fetching student stats:", error);
      return {
        totalStudents: 0,
        activeStudents: 0,
        batchCounts: {},
      };
    }
  }
}
