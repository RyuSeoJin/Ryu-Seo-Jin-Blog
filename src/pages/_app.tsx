import type { AppProps } from "next/app"
import Head from "next/head"
import { useEffect } from "react"
import Layout from "src/components/Layout"
import { startTrail } from "src/lib/trail"
import { areaOf, type Work } from "src/lib/works"
import "src/styles/globals.css"
import "src/styles/site.css"

export default function App({ Component, pageProps }: AppProps) {
  useEffect(startTrail, [])
  const work: Work | undefined = pageProps.work || pageProps.works?.find((w: Work) => w.id === pageProps.id)
  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <Layout area={work && areaOf(work).href}>
        <Component {...pageProps} />
      </Layout>
    </>
  )
}
