export const PLAN_LIMITS = {
  FREE: {
    maxCustomers: 5,
    maxChargesPerMonth: 10,
    maxScheduledMessages: 5,
    maxBulkSendContacts: 5,
    canExport: false,
    canAutoFine: false,
    canPushNotifications: false,
    price: 0,
    label: "FREE",
  },
  MEDIUM: {
    maxCustomers: 50,
    maxChargesPerMonth: 100,
    maxScheduledMessages: 30,
    maxBulkSendContacts: 30,
    canExport: true,
    canAutoFine: true,
    canPushNotifications: true,
    price: 49.90,
    label: "MEDIUM",
  },
  PRO: {
    maxCustomers: Infinity,
    maxChargesPerMonth: Infinity,
    maxScheduledMessages: Infinity,
    maxBulkSendContacts: Infinity,
    canExport: true,
    canAutoFine: true,
    canPushNotifications: true,
    price: 79.90,
    label: "PRO",
  },
} as const;

export type PlanType = "FREE" | "MEDIUM" | "PRO";

export function getLimits(plan: PlanType) {
  return PLAN_LIMITS[plan];
}

export function isPro(plan: PlanType) {
  return plan === "PRO";
}

export function isMediumOrAbove(plan: PlanType) {
  return plan === "MEDIUM" || plan === "PRO";
}
