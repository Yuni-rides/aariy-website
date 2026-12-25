import { Badge } from "@/components/ui";
import type { OrderStatus } from "@/types";
import { ORDER_STATUS, subOrderStatus } from "../lib/order-status";

export function OrderStatusBadge({ status }: { status: OrderStatus | string }) {
  const { label, tone } = ORDER_STATUS[status as OrderStatus] ?? subOrderStatus(status);
  return <Badge tone={tone}>{label}</Badge>;
}
