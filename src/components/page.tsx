import { cn } from '@/lib/utils'
import { ComponentProps, ReactNode } from 'react'

export function Page(props: {
  children: ReactNode
} & ComponentProps<'div'>) {
  return (
    <div className={cn('w-full h-full p-6 flex flex-col', props.className)}>
      {props.children}
    </div>
  )
}
