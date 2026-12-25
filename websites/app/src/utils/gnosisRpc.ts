import { JsonRpcProvider } from 'ethers'
import { GNOSIS_RPC_URLS } from 'consts/index'

// A public endpoint that has not answered by now is treated as down.
const TIMEOUT_MS = 5_000

/**
 * The chain is known, so skip ethers' network detection: without `staticNetwork`
 * a provider whose endpoint is down retries detection every second for ever.
 */
export const createGnosisProvider = (url: string) =>
  new JsonRpcProvider(url, 100, { staticNetwork: true })

/**
 * Reads from Gnosis, moving to the next public endpoint when one fails or stalls.
 * Throws the last error only when every endpoint has failed.
 */
export const readGnosis = async <T>(
  read: (provider: JsonRpcProvider) => Promise<T>,
  urls: readonly string[] = GNOSIS_RPC_URLS,
  timeoutMs = TIMEOUT_MS,
): Promise<T> => {
  let lastError: unknown = new Error('No Gnosis endpoint is configured')
  for (const url of urls) {
    const provider = createGnosisProvider(url)
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      const reading = read(provider)
      // Abandoned after the timeout it may still fail later; that is not an unhandled rejection.
      reading.catch(() => undefined)
      return await Promise.race([
        reading,
        new Promise<never>((_, reject) => {
          timer = setTimeout(
            () => reject(new Error(`${url} did not answer in ${timeoutMs}ms`)),
            timeoutMs,
          )
        }),
      ])
    } catch (error) {
      lastError = error
    } finally {
      clearTimeout(timer)
      provider.destroy()
    }
  }
  throw lastError
}
