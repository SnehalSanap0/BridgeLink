import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../contexts/AuthContext';
import { Eye, EyeOff, Mail, Lock, Shield, AlertCircle, CheckCircle, ArrowLeft, ArrowRight } from 'lucide-react';
import { Stepper } from '../components/ui/stepper';
import CollegeDropdown from '../components/ui/CollegeDropdown';
import Header from '../components/Header';
import Footer from '../components/Footer';

const AdminSignupPage: React.FC = () => {
  const navigate = useNavigate();
  const { signUpAdmin } = useAuth();
  const [currentStep, setCurrentStep] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [emailDomainError, setEmailDomainError] = useState('');
  const [formData, setFormData] = useState({
    firstName: '',
    middleName: '',
    lastName: '',
    email: '',
    password: '',
    college: '',
    branch: ''
  });

  const steps = ['Personal Info', 'College & Branch', 'Account Setup'];

  const branches = [
    'Computer Science',
    'Information Technology',
    'Electronics and Communication',
    'Mechanical Engineering',
    'Civil Engineering',
    'Electrical Engineering',
    'Chemical Engineering',
    'Aerospace Engineering',
    'Biotechnology',
    'Business Administration'
  ];

  const validateEmailDomain = (email: string) => {
    // Accept any valid email format
    return email.includes('@') && email.includes('.');
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    if (name === 'email') {
      if (value && !validateEmailDomain(value)) {
        setEmailDomainError('Please enter a valid email address');
      } else {
        setEmailDomainError('');
      }
    }
  };

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (formData.password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    if (!validateEmailDomain(formData.email)) {
      setError('Please enter a valid email address');
      return;
    }

    setLoading(true);

    try {
      await signUpAdmin({
        firstName: formData.firstName,
        middleName: formData.middleName,
        lastName: formData.lastName,
        email: formData.email,
        password: formData.password,
        college: formData.college,
        branch: formData.branch
      });
      
      navigate('/admin/dashboard');
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create admin account';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <div className="space-y-4">
            <div className="space-y-4">
              <input
                id="firstName"
                name="firstName"
                type="text"
                required
                className="input-field py-3 px-4"
                placeholder="First Name"
                value={formData.firstName}
                onChange={handleInputChange}
              />
              <input
                id="middleName"
                name="middleName"
                type="text"
                className="input-field py-3 px-4"
                placeholder="Middle Name"
                value={formData.middleName}
                onChange={handleInputChange}
              />
              <input
                id="lastName"
                name="lastName"
                type="text"
                required
                className="input-field py-3 px-4"
                placeholder="Last Name"
                value={formData.lastName}
                onChange={handleInputChange}
              />
            </div>
          </div>
        );

      case 1:
        return (
          <div className="space-y-4">
            <div className="space-y-4">
              <CollegeDropdown
                value={formData.college}
                onChange={(value) => setFormData(prev => ({ ...prev, college: value }))}
                required
                className="py-3 px-4"
              />
              <select
                id="branch"
                name="branch"
                required
                className="input-field py-3 px-4"
                style={{
                  appearance: 'none',
                  backgroundImage: `url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6,9 12,15 18,9'%3e%3c/polyline%3e%3c/svg%3e")`,
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: '1rem center',
                  backgroundSize: '1.5rem',
                  paddingRight: '3rem'
                }}
                value={formData.branch}
                onChange={handleInputChange}
              >
                <option value="">Select Branch</option>
                {branches.map((branch) => (
                  <option key={branch} value={branch}>
                    {branch}
                  </option>
                ))}
              </select>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-4">
            <div className="space-y-4">
              {/* Email */}
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
                  <Mail className="h-4 w-4 text-gray-300" />
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  className={`input-field py-3 pl-10 pr-4 ${emailDomainError ? 'border-red-500' : ''}`}
                  placeholder="College Email"
                  value={formData.email}
                  onChange={handleInputChange}
                />
                {formData.email && !emailDomainError && (
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  </div>
                )}
              </div>
              {emailDomainError && (
                <p className="text-sm text-red-400">{emailDomainError}</p>
              )}

              {/* Password */}
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
                  <Lock className="h-4 w-4 text-gray-400" />
                </div>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  className="input-field py-3 pl-10 pr-10"
                  placeholder="Password"
                  value={formData.password}
                  onChange={handleInputChange}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 text-gray-400 hover:text-gray-300" />
                  ) : (
                    <Eye className="h-4 w-4 text-gray-400 hover:text-gray-300" />
                  )}
                </button>
              </div>

              {/* Confirm Password */}
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
                  <Lock className="h-4 w-4 text-gray-400" />
                </div>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  className="input-field py-3 pl-10 pr-10"
                  placeholder="Confirm Password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4 text-gray-400 hover:text-gray-300" />
                  ) : (
                    <Eye className="h-4 w-4 text-gray-400 hover:text-gray-300" />
                  )}
                </button>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-black">
      <Header />
      
      <div className="min-h-screen flex items-center justify-center py-16 px-6 sm:px-8 lg:px-12 relative overflow-hidden">
        {/* Background effects */}
        <div className="absolute inset-0 bg-black">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-red-500/3 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-red-400/5 rounded-full blur-2xl animate-pulse delay-1000"></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-red-600/4 rounded-full blur-3xl animate-pulse delay-500"></div>
        </div>
        
        <div className="relative z-10 max-w-lg w-full mx-4" style={{backgroundColor: 'rgba(0, 0, 0, 0.9)', backdropFilter: 'blur(12px)', border: '1px solid rgb(31, 41, 55)', borderRadius: '1rem', padding: '1.5rem 2rem', boxShadow: '0 25px 50px -12px rgba(239, 68, 68, 0.1)', transition: 'all 0.3s ease'}}>
          {/* Header */}
          <div className="text-center mb-4">
            <div className="flex justify-center mb-2">
              <div className="p-1.5 bg-red-500/10 rounded-full">
                <Shield className="w-5 h-5 text-blue-500" />
              </div>
            </div>
            {/* <h1 className="text-2xl font-bold text-white mb-1">Admin Registration</h1> */}
            <p className="text-gray-400 text-sm">Create an administrator account</p>
          </div>

          {/* Stepper */}
          <Stepper steps={steps} currentStep={currentStep} className="mb-4" />

          {error && (
            <div className="bg-red-900/10 border border-red-500/30 rounded-xl p-4 flex items-center space-x-2 backdrop-blur-sm mb-6">
              <AlertCircle className="w-5 h-5 text-red-400" />
              <span className="text-red-300 text-sm font-light">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {renderStepContent()}

            {/* Navigation Buttons */}
            <div className="flex justify-between items-center pt-4 mt-4">
              <button
                type="button"
                onClick={handleBack}
                className="text-gray-300 hover:text-white transition-colors duration-300 flex items-center space-x-2"
              >
                <ArrowLeft className="w-5 h-5" />
                <span>Back</span>
              </button>

              {currentStep < steps.length - 1 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={
                    (currentStep === 0 && (!formData.firstName || !formData.lastName)) ||
                    (currentStep === 1 && (!formData.college || !formData.branch))
                  }
                  className="text-gray-300 hover:text-white transition-colors duration-300 flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span>Next</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={loading || !!emailDomainError || !formData.email || !formData.password || !confirmPassword}
                  className="text-red-300 hover:text-blue-400 transition-colors duration-300 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <LoadingSpinner size="sm" fullScreen={false} />
                  ) : (
                    'Create Admin Account'
                  )}
                </button>
              )}
            </div>
          </form>

          <div className="text-center pt-4">
            <span className="text-gray-300 font-light">Already have an account? </span>
            <Link to="/login" className="font-medium text-blue-400 hover:text-blue-300 transition-all duration-300">
              Sign in
            </Link>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default AdminSignupPage;
