import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth } from '../firebase/config';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { Activity, LayoutDashboard, Database, Zap } from 'lucide-react';

const Home = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleAuth = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      <div className="md:w-1/2 bg-primary-600 flex flex-col justify-center items-center p-12 text-white">
        <div className="max-w-md w-full space-y-8">
          <div className="flex items-center space-x-3 mb-6">
            <LayoutDashboard className="h-10 w-10" />
            <h1 className="text-3xl font-bold font-sans">DataViz Dash</h1>
          </div>
          <h2 className="text-4xl font-extrabold leading-tight">
            Build Stunning VisualDashboards in Minutes.
          </h2>
          <p className="text-primary-100 text-lg">
            Upload your CSV, drag & drop widgets, and export professional reports effortlessly. No code required.
          </p>
          <div className="flex flex-col space-y-4 mt-8">
            <div className="flex items-center space-x-3 text-primary-100">
              <div className="p-2 bg-primary-700/50 rounded-lg">
                <Database className="h-6 w-6 text-primary-300" />
              </div>
              <span className="text-lg font-medium">CSV Uploading</span>
            </div>
            <div className="flex items-center space-x-3 text-primary-100">
              <div className="p-2 bg-primary-700/50 rounded-lg">
                <Zap className="h-6 w-6 text-primary-300" />
              </div>
              <span className="text-lg font-medium">Smart Auto-suggest</span>
            </div>
          </div>
        </div>
      </div>
      
      <div className="md:w-1/2 flex items-center justify-center p-8">
        <div className="w-full max-w-md bg-white p-10 rounded-2xl shadow-xl border border-slate-100">
          <h3 className="text-2xl font-bold text-slate-800 mb-2">
            {isLogin ? 'Welcome Back' : 'Create Account'}
          </h3>
          <p className="text-slate-500 mb-8">
            {isLogin ? 'Enter your credentials to access your dashboards.' : 'Join us and start building dashboards today.'}
          </p>

          <form onSubmit={handleAuth} className="space-y-5">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}
            
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all outline-none text-slate-900 font-medium"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
              <input
                type="password"
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all outline-none text-slate-900 font-medium"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-lg transition-all shadow-lg shadow-primary-200 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <Activity className="animate-spin h-5 w-5 mr-2" />
              ) : null}
              {isLogin ? 'Sign In' : 'Sign Up'}
            </button>
          </form>

          <div className="mt-8 text-center">
            <button
              onClick={() => setIsLogin(!isLogin)}
              className="text-primary-600 font-semibold hover:underline"
            >
              {isLogin ? "Don't have an account? Sign Up" : 'Already have an account? Sign In'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;
