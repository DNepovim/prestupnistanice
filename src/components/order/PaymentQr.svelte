<script lang="ts">
  import { encode } from 'uqr'

  type Props = {
    payload: string
    description: string
  }

  const { payload, description }: Props = $props()

  const QUIET_ZONE = 4

  const matrix = $derived(encode(payload, { ecc: 'M', border: 0 }))
  const extent = $derived(matrix.size + QUIET_ZONE * 2)
  const path = $derived(
    matrix.data
      .flatMap((row, y) =>
        row.flatMap((isDark, x) =>
          isDark ? [`M${String(x + QUIET_ZONE)} ${String(y + QUIET_ZONE)}h1v1h-1z`] : [],
        ),
      )
      .join(''),
  )
</script>

<svg
  role="img"
  aria-label={description}
  data-payload={payload}
  viewBox={`0 0 ${String(extent)} ${String(extent)}`}
  class="size-52 shrink-0 bg-white shadow-[0_0.2rem_0.9rem_rgba(0,0,0,0.18)]"
  shape-rendering="crispEdges"
>
  <path d={path} fill="black" />
</svg>
