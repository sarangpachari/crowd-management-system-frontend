import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import kloudspotLogo from '../assets/kloudspot-logo.png'
import officeLogin from '../assets/office-login.png'

export function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login({ email: email.trim(), password })
      navigate(location.state?.from?.pathname || '/overview', { replace: true })
    } catch (err) {
      setError(err.message || 'We could not sign you in. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="login-page" style={{ '--office-image': `url(${officeLogin})` }}>
      <section className="login-intro">
        <h1>
          Welcome to the
          <br />
          Crowd Management System
        </h1>
      </section>

      <section className="login-panel">
        <form className="login-card" onSubmit={submit}>
          <div className="login-card-header">
            <div className="brand">
              <img className="logo-mark" src={kloudspotLogo} alt="Kloudspot" />
              <span>kloudspot</span>
            </div>
          </div>

          <div className="login-form-content">
            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}

            <label>
              Log In *
              <input
                type="text"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="Enter your login ID"
              />
            </label>

            <label>
              Password *
              <span className="password-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>

            <button className="primary-button" disabled={submitting}>
              {submitting ? 'Logging in…' : 'Login'}
            </button>
          </div>
        </form>
      </section>
    </main>
  )
}
