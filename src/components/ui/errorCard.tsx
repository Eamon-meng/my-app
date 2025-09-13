export default function ErrorCard({ 
  title, 
  error, 
  onRetry 
}: { 
  title: string
  error: string
  onRetry: () => void 
}) {
  return (
    <div className="bg-white shadow rounded-lg p-6 text-red-600">
      <h2 className="text-lg font-semibold mb-2">{title}</h2>
      <p>加载失败: {error}</p>
      <button 
        onClick={onRetry}
        className="mt-2 px-4 py-2 bg-blue-500 text-white rounded"
      >
        重试
      </button>
    </div>
  )
}