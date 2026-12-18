type StyleValue = string | number

export type OgElement = {
  type: string
  props: {
    style?: Record<string, StyleValue>
    src?: string
    width?: number
    height?: number
    children: (OgElement | string)[]
  }
}

type ElementProps = {
  style?: Record<string, StyleValue>
  src?: string
  width?: number
  height?: number
}

export const h = (
  type: string,
  props: ElementProps,
  ...children: (OgElement | string)[]
): OgElement => ({ type, props: { ...props, children } })
