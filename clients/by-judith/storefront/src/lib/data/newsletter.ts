"use server"

import { sdk } from "@lib/config"

/**
 * Newsletter sign-up with double opt-in (vewao-clients#98). The platform
 * e-mails a confirmation link; the address joins the list (a Resend segment)
 * only once its owner confirms on /newsletter/potvrzeni.
 */
export type NewsletterSource = "footer" | "magazin" | "registration" | "checkout"
const SOURCES: NewsletterSource[] = ["footer", "magazin", "registration", "checkout"]

export async function requestNewsletter(email: string, source: NewsletterSource): Promise<"sent" | "invalid" | "error"> {
  const address = email.trim()
  if (!address) return "invalid"
  try {
    await sdk.client.fetch("/store/newsletter", { method: "POST", body: { email: address, source } })
    return "sent"
  } catch (error) {
    return (error as { status?: number }).status === 400 ? "invalid" : "error"
  }
}

/** The sign-up form's action. */
export async function subscribeNewsletter(_state: unknown, formData: FormData) {
  const source = String(formData.get("source") ?? "")
  return requestNewsletter(String(formData.get("email") ?? ""),
    SOURCES.includes(source as NewsletterSource) ? (source as NewsletterSource) : "footer")
}

/** The confirm button behind the e-mailed link. */
export async function confirmNewsletter(_state: unknown, formData: FormData): Promise<"confirmed" | "invalid" | "error"> {
  const token = String(formData.get("token") ?? "")
  if (!token) return "invalid"
  try {
    await sdk.client.fetch("/store/newsletter/confirm", { method: "POST", body: { token } })
    return "confirmed"
  } catch (error) {
    return (error as { status?: number }).status === 400 ? "invalid" : "error"
  }
}
