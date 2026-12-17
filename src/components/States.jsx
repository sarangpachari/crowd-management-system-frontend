import { AlertCircle, LoaderCircle } from 'lucide-react'
export function LoadingState({ label = 'Loading data…' }) { return <div className="state"><LoaderCircle className="spin" size={24} /><span>{label}</span></div> }
export function ErrorState({ message, onRetry }) { return <div className="state error-state"><AlertCircle size={24} /><span>{message}</span>{onRetry && <button className="text-button" onClick={onRetry}>Try again</button>}</div> }
export function EmptyState({ message = 'No data is available for this period.' }) { return <div className="state empty-state"><span>{message}</span></div> }
