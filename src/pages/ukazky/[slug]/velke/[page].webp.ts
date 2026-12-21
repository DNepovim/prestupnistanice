import type { APIRoute, GetStaticPaths } from 'astro'
import { getCollection } from 'astro:content'

import {
  getSamplePagePaths,
  renderSamplePage,
  SAMPLE_PAGE_LARGE_WIDTH,
  type SamplePage,
} from '@/utils/samplePages'

export const getStaticPaths = (async () =>
  getSamplePagePaths(await getCollection('book'))) satisfies GetStaticPaths

export const GET: APIRoute<{ samplePage: SamplePage }> = async ({ props }) =>
  renderSamplePage(props.samplePage, SAMPLE_PAGE_LARGE_WIDTH)
