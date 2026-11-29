import dns from "node:dns/promises";
import net from "node:net";

const isPrivateIPv4 = (ip: string): boolean => {
  const parts = ip.split(".").map(Number);
  if (
    parts.length !== 4 ||
    parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)
  )
    return true;
  const [a, b, c] = parts as [number, number, number, number];
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && (b === 0 || b === 168 || (b === 88 && c === 99))) ||
    (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
    (a === 203 && b === 0 && c === 113) ||
    (a === 100 && b >= 64 && b <= 127) ||
    a >= 224
  );
};

const isPrivateIPv6 = (ip: string): boolean => {
  const normalized = ip.toLowerCase().trim();
  const firstGroup = Number.parseInt(normalized.split(":")[0] || "0", 16);
  if (firstGroup < 0x2000 || firstGroup > 0x3fff) return true;
  if (
    normalized.startsWith("2001:db8:") ||
    normalized.startsWith("2001:10:") ||
    normalized.startsWith("2001:20:") ||
    normalized.startsWith("2002:") ||
    normalized.startsWith("3fff:")
  ) {
    return true;
  }
  return false;
};

export const isRestrictedIP = (ip: string): boolean => {
  const version = net.isIP(ip);
  if (version === 4) return isPrivateIPv4(ip);
  if (version === 6) return isPrivateIPv6(ip);
  return true;
};

export const validatePublicUrl = async (
  rawUrl: string,
): Promise<{
  valid: boolean;
  reason?: string;
  normalizedUrl?: string;
}> => {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false, reason: "Invalid URL format." };
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:")
    return {
      valid: false,
      reason: "Only HTTP and HTTPS protocols are allowed.",
    };
  if (parsed.username || parsed.password)
    return {
      valid: false,
      reason: "URLs with embedded credentials are not allowed.",
    };
  const hostname = parsed.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (
    !hostname ||
    hostname === "localhost" ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal")
  )
    return {
      valid: false,
      reason: "Local or internal hostnames are not allowed.",
    };
  if (net.isIP(hostname) !== 0) {
    if (isRestrictedIP(hostname))
      return {
        valid: false,
        reason: "Private or reserved IP addresses are not allowed.",
      };
    return { valid: true, normalizedUrl: parsed.toString() };
  }
  try {
    const records = await dns.lookup(hostname, { all: true });
    if (!records || records.length === 0)
      return { valid: false, reason: "Domain could not be resolved." };
    for (const record of records)
      if (isRestrictedIP(record.address))
        return {
          valid: false,
          reason: "Domain resolves to a private or restricted IP address.",
        };
  } catch {
    return { valid: false, reason: "Unable to resolve domain DNS." };
  }
  return { valid: true, normalizedUrl: parsed.toString() };
};
