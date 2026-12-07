export function isPrivateFileName(name: string) {
  return /^\.env|^\.(?:git|npmrc|netrc)$|^id_(?:rsa|dsa|ecdsa|ed25519)$|\.(?:key|pem|p12|pfx|jks)$/i.test(name);
}
