import { ReactNode } from 'react'

export default async function DebugLayout(props: {
  children: ReactNode
}) {
  return (
    <div className="w-screen h-screen flex flex-col">
      {props.children}
    </div>
  )
}
