import { useQuery, keepPreviousData } from "@tanstack/react-query"
import { useWalletStore } from "@/shared/stores/wallet-store"
import { fetchTransactions } from "@/shared/lib/ton/balance"
import { parseTransactions } from "@/shared/lib/ton/transactions"

export function useTransactions() {
  const activeWallet = useWalletStore((s) => s.getActiveWallet())

  return useQuery({
    queryKey: ["transactions", activeWallet?.address],
    queryFn: async () => {
      const raw = await fetchTransactions(activeWallet!.address, 20)
      return parseTransactions(raw, activeWallet!.address)
    },
    enabled: !!activeWallet?.address,
    refetchInterval: 10_000,
    placeholderData: keepPreviousData,
    meta: { toastOnError: true },
  })
}
