'use client';
import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

/**
 * Renders its props onto its single child instead of a wrapper element.
 * Lets <Button asChild><Link/></Button> produce one <a>, not a button
 * wrapping a link — which is invalid HTML and breaks keyboard navigation.
 *
 * The child keeps its own children; only className and the remaining
 * props are merged onto it.
 */
export function Slot({
  children,
  className,
  ...props
}: { children?: ReactNode; className?: string } & Record<string, unknown>) {
  const only = Children.toArray(children).find(isValidElement) as
    | ReactElement<{ className?: string }>
    | undefined;

  if (!only) {
    throw new Error('Slot (asChild) expects exactly one React element child.');
  }

  return cloneElement(only, {
    ...props,
    className: cn(className, only.props.className),
  } as Record<string, unknown>);
}
