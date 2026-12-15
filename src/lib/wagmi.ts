import { createConfig, http } from "wagmi";
import {
  mainnet,
  base,
  arbitrum,
  optimism,
  polygon,
  bsc,
  avalanche,
  linea,
  baseSepolia,
} from "wagmi/chains";
import { injected } from "wagmi/connectors";

export const SUPPORTED_EVM_CHAINS = [
  base,
  mainnet,
  arbitrum,
  optimism,
  polygon,
  bsc,
  avalanche,
  linea,
  baseSepolia,
] as const;

export const wagmiConfig = createConfig({
  chains: [
    base,
    mainnet,
    arbitrum,
    optimism,
    polygon,
    bsc,
    avalanche,
    linea,
    baseSepolia,
  ],
  connectors: [
    injected({
      shimDisconnect: true,
    }),
  ],
  transports: {
    [base.id]: http(),
    [mainnet.id]: http(),
    [arbitrum.id]: http(),
    [optimism.id]: http(),
    [polygon.id]: http(),
    [bsc.id]: http(),
    [avalanche.id]: http(),
    [linea.id]: http(),
    [baseSepolia.id]: http(),
  },
  ssr: true,
});
