import { useQuery, keepPreviousData } from "@tanstack/react-query"
import { useWalletStore } from "@/shared/stores/wallet-store"
import { fetchBalance } from "@/shared/lib/ton/balance"

export function useBalance() {
  const activeWallet = useWalletStore((s) => s.getActiveWallet())

  return useQuery({
    queryKey: ["balance", activeWallet?.address],
    queryFn: () => fetchBalance(activeWallet!.address),
    enabled: !!activeWallet?.address,
    refetchInterval: 10_000,
    placeholderData: keepPreviousData,
    meta: { toastOnError: true },
  })
}
