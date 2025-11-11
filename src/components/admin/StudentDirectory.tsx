import React, { useState, useMemo, useEffect } from "react";
import {
  Search,
  Users,
  Mail,
  CheckCircle,
  XCircle,
  AlertCircle,
  ArrowLeft,
} from "lucide-react";
import type { Student } from "../../types/student";
import { StudentService } from "../../services/studentService";
import { useAuthStore } from "../../store/useAuthStore";

const StudentDirectory: React.FC = () => {
  const { user } = useAuthStore();
  const [selectedBatch, setSelectedBatch] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"batches" | "students">("batches");

  // Fetch students from Firebase
  useEffect(() => {
    const fetchStudents = async () => {
      if (!user?.college || !user?.branch) {
        setError("Admin college and branch information not available");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const fetchedStudents =
          await StudentService.getStudentsByCollegeAndBranch(
            user.college,
            user.branch
          );
        setStudents(fetchedStudents);
      } catch (err) {
        console.error("Error fetching students:", err);
        setError(
          err instanceof Error ? err.message : "Failed to fetch students"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchStudents();
  }, [user?.college, user?.branch]);

  // Group students by batch year
  const batchGroups = useMemo(() => {
    const grouped = students.reduce((acc, student) => {
      if (!acc[student.batchYear]) {
        acc[student.batchYear] = [];
      }
      acc[student.batchYear].push(student);
      return acc;
    }, {} as Record<number, Student[]>);

    return Object.entries(grouped)
      .map(([year, students]) => ({
        year: parseInt(year),
        students: students.sort((a, b) =>
          a.firstName.localeCompare(b.firstName)
        ),
        count: students.length,
        activeCount: students.filter((s) => s.isActive).length,
      }))
      .sort((a, b) => b.year - a.year);
  }, [students]);

  // Filter students for selected batch
  const filteredStudents = useMemo(() => {
    if (!selectedBatch) return [];

    let filtered = students.filter(
      (student) => student.batchYear === selectedBatch
    );

    if (searchQuery) {
      filtered = filtered.filter(
        (student) =>
          student.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          student.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          student.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
          student.rollNumber?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    return filtered.sort((a, b) => a.firstName.localeCompare(b.firstName));
  }, [students, selectedBatch, searchQuery]);

  // const totalStudents = students.length;

  const handleBatchClick = (batchYear: number) => {
    setSelectedBatch(batchYear);
    setViewMode("students");
    setSearchQuery("");
  };

  const handleBackToBatches = () => {
    setViewMode("batches");
    setSelectedBatch(null);
    setSearchQuery("");
  };

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-600 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading students...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-white mb-2">
            Error Loading Students
          </h3>
          <p className="text-gray-400 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (viewMode === "batches") {
    return (
      <div className="space-y-6">
        {/* Header */}
        {/* <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Student Directory</h1>
            <p className="text-gray-400">Select a batch year to view students</p>
          </div>
          <div className="flex items-center space-x-4 text-sm text-gray-400">
            <span className="flex items-center">
              <Users className="h-4 w-4 mr-1" />
              {totalStudents} Total Students
            </span>
          </div>
        </div> */}

        {/* Batch Year Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {batchGroups.map((batch) => (
            <div
              key={batch.year}
              onClick={() => handleBatchClick(batch.year)}
              className="rounded-lg p-6 border border-gray-800 hover:border-gray-600 cursor-pointer transition-all duration-200 hover:bg-gray-750"
              style={{ backgroundColor: "rgb(30, 30, 32)" }}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold text-white">
                  Batch {batch.year}
                </h3>
                <Users className="h-6 w-6 text-gray-400" />
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Total Students</span>
                  <span className="text-white font-medium">{batch.count}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Students List View
  return (
    <div className="space-y-6">
      {/* Header with Back Button */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={handleBackToBatches}
            className="flex items-center px-3 py-2 text-gray-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Batches
          </button>
          {/* <div>
            <h1 className="text-2xl font-bold text-white">Batch {selectedBatch} Students</h1>
            <p className="text-gray-400">{filteredStudents.length} students found</p>
          </div> */}
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
        <input
          type="text"
          placeholder="Search students by name, email, or roll number..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-600 focus:border-gray-600"
        />
      </div>

      {/* Students List */}
      <div className="space-y-3">
        {filteredStudents.length === 0 ? (
          <div className="text-center py-12">
            <Users className="h-16 w-16 text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-white mb-2">
              No students found
            </h3>
            <p className="text-gray-400">Try adjusting your search criteria</p>
          </div>
        ) : (
          filteredStudents.map((student) => (
            <div
              key={student.id}
              className="rounded-lg p-4 border border-gray-800 hover:border-gray-600 transition-colors"
              style={{ backgroundColor: "rgb(30, 30, 32)" }}
            >
              <div className="grid grid-cols-3 items-center gap-4">
                {/* Profile and Name */}
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 bg-gray-600 rounded-full flex items-center justify-center">
                    <span className="text-white text-sm font-medium">
                      {student.firstName?.charAt(0).toUpperCase() || "U"}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-medium text-white">
                      {student.firstName} {student.lastName}
                    </h3>
                  </div>
                </div>

                {/* Email */}
                <div className="flex items-center justify-center">
                  <div className="flex items-center space-x-2">
                    <Mail className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-300">{student.email}</span>
                  </div>
                </div>

                {/* Verify Button */}
                <div className="flex items-center justify-end">
                  <button
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors border ${
                      student.emailVerified
                        ? "bg-gray-800 border-gray-600 text-gray-300 cursor-default"
                        : "bg-gray-700 border-gray-600 text-gray-200 hover:bg-gray-600"
                    }`}
                  >
                    {student.emailVerified ? (
                      <>
                        <CheckCircle className="h-3 w-3 inline mr-1.5 text-green-400" />
                        Verified
                      </>
                    ) : (
                      <>
                        <XCircle className="h-3 w-3 inline mr-1.5 text-gray-400" />
                        Verify
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default StudentDirectory;
