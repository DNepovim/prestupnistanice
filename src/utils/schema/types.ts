export type JsonLdNode = { [key: string]: JsonLdValue | undefined }

export type JsonLdValue = string | number | boolean | null | JsonLdValue[] | JsonLdNode
