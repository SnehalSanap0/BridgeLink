const Jobs: React.FC = () => {
    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100 p-4">
            <h1 className="text-4xl font-bold mb-6 text-gray-800">Job Listings</h1>
            <div className="w-full max-w-3xl space-y-4">
                {/* Example Job Card */}
                <div className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow">
                    <h2 className="text-2xl font-semibold mb-2 text-gray-900">Software Engineer</h2>
                    <p className="text-gray-700 mb-4">Join our dynamic team to build innovative software solutions.</p>
                    <div className="flex justify-between items-center">
                        <span className="text-gray-600">Location: Remote</span>
                        <a href="#" className="text-blue-500 hover:underline">Apply Now</a>
                    </div>
                </div>
                {/* Add more job cards as needed */}
            </div>
        </div>
    );
}
export default Jobs;