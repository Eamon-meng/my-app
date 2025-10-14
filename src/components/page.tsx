import { ComponentProps, ReactNode } from 'react'

export function Page(props: {
  children: ReactNode
} & ComponentProps<'div'>) {
  return (
    <div className="w-full h-full p-6 flex flex-col">
      {props.children}
    </div>
  )
}
