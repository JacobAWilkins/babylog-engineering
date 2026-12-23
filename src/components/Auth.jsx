import { useState } from 'react'
import { FcGoogle } from 'react-icons/fc'
import { supabase } from '../lib/supabaseClient'
import LegalModal from './LegalModal'

function Auth() {
  const [isSignUp, setIsSignUp] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false)
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [showPrivacyModal, setShowPrivacyModal] = useState(false)
  const [showTermsModal, setShowTermsModal] = useState(false)

  const handleGoogleSignIn = async () => {
    setError('')
    setMessage('')

    if (!supabase) {
      setError('Missing Supabase configuration. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.')
      return
    }

    // Check if sign up requires legal agreement
    if (isSignUp && (!acceptedPrivacy || !acceptedTerms)) {
      setError('You must accept the Privacy Policy and Terms of Service to create an account.')
      return
    }

    setLoading(true)
    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
        },
      })
      if (oauthError) throw oauthError
    } catch (err) {
      setError(err?.message || 'Google sign-in failed.')
      setLoading(false)
    }
  }

  const handleAuth = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')

    if (!supabase) {
      setError('Missing Supabase configuration. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.')
      return
    }

    // Check if sign up requires legal agreement
    if (isSignUp && (!acceptedPrivacy || !acceptedTerms)) {
      setError('You must accept the Privacy Policy and Terms of Service to create an account.')
      return
    }

    setLoading(true)
    try {
      if (isSignUp) {
        const { error: signUpError } = await supabase.auth.signUp({
          email,
          password,
        })
        if (signUpError) throw signUpError
        setMessage('Check your email to confirm your account.')
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        })
        if (signInError) throw signInError
      }
    } catch (err) {
      setError(err?.message || 'Authentication failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1>BabyLog</h1>
        <p className="auth-subtitle">Sign in to keep your data safe and synced.</p>

        <button
          type="button"
          className="btn btn-google"
          onClick={handleGoogleSignIn}
          disabled={loading}
        >
          <span className="auth-google-icon"><FcGoogle /></span>
          {loading ? 'Please wait...' : 'Continue with Google'}
        </button>

        <div className="auth-divider">
          <span>or</span>
        </div>

        <form className="auth-form" onSubmit={handleAuth}>
          <label htmlFor="auth-email">Email</label>
          <input
            id="auth-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />

          <label htmlFor="auth-password">Password</label>
          <input
            id="auth-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
          />

          {error && <div className="auth-error">{error}</div>}
          {message && <div className="auth-message">{message}</div>}

          {isSignUp && (
            <div className="auth-legal-section">
              <label className="legal-checkbox-auth">
                <input
                  type="checkbox"
                  checked={acceptedPrivacy}
                  onChange={(e) => setAcceptedPrivacy(e.target.checked)}
                />
                <span>
                  I accept the{' '}
                  <button
                    type="button"
                    className="legal-link"
                    onClick={() => setShowPrivacyModal(true)}
                  >
                    Privacy Policy
                  </button>
                </span>
              </label>

              <label className="legal-checkbox-auth">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                />
                <span>
                  I accept the{' '}
                  <button
                    type="button"
                    className="legal-link"
                    onClick={() => setShowTermsModal(true)}
                  >
                    Terms of Service
                  </button>
                </span>
              </label>
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Please wait...' : isSignUp ? 'Create Account' : 'Sign In'}
          </button>
        </form>

        <button
          type="button"
          className="auth-toggle"
          onClick={() => {
            setIsSignUp(!isSignUp)
            setError('')
            setMessage('')
            setAcceptedPrivacy(false)
            setAcceptedTerms(false)
          }}
        >
          {isSignUp ? 'Already have an account? Sign in' : "Don't have an account? Sign up"}
        </button>
      </div>

      <LegalModal
        isOpen={showPrivacyModal}
        onClose={() => setShowPrivacyModal(false)}
        onAccept={() => {
          setAcceptedPrivacy(true)
          setShowPrivacyModal(false)
        }}
        type="privacy"
      />

      <LegalModal
        isOpen={showTermsModal}
        onClose={() => setShowTermsModal(false)}
        onAccept={() => {
          setAcceptedTerms(true)
          setShowTermsModal(false)
        }}
        type="terms"
      />
    </div>
  )
}

export default Auth
