import { describe, it, expect, beforeEach } from "vitest"
import {
  deriveKey,
  encryptMnemonic,
  decryptMnemonic,
  exportKeyMaterial,
  importKeyMaterial,
  storeSessionKey,
  getSessionKey,
  clearSessionKey,
} from "../crypto-storage"

const TEST_PASSWORD = "test-password-123"
const TEST_MNEMONIC =
  "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon art"

describe("crypto-storage", () => {
  describe("deriveKey", () => {
    it("returns a CryptoKey from password and salt", async () => {
      const salt = crypto.getRandomValues(new Uint8Array(16))
      const key = await deriveKey(TEST_PASSWORD, salt)
      expect(key).toBeInstanceOf(CryptoKey)
      expect(key.algorithm.name).toBe("AES-GCM")
    })

    it("same password + same salt produces same key material", async () => {
      const salt = crypto.getRandomValues(new Uint8Array(16))
      const key1 = await deriveKey(TEST_PASSWORD, salt)
      const key2 = await deriveKey(TEST_PASSWORD, salt)
      const raw1 = await crypto.subtle.exportKey("raw", key1)
      const raw2 = await crypto.subtle.exportKey("raw", key2)
      expect(new Uint8Array(raw1)).toEqual(new Uint8Array(raw2))
    })

    it("different passwords produce different key material", async () => {
      const salt = crypto.getRandomValues(new Uint8Array(16))
      const key1 = await deriveKey(TEST_PASSWORD, salt)
      const key2 = await deriveKey("different-password", salt)
      const raw1 = await crypto.subtle.exportKey("raw", key1)
      const raw2 = await crypto.subtle.exportKey("raw", key2)
      expect(new Uint8Array(raw1)).not.toEqual(new Uint8Array(raw2))
    })
  })

  describe("encrypt / decrypt roundtrip", () => {
    it("encrypts and decrypts mnemonic successfully", async () => {
      const salt = crypto.getRandomValues(new Uint8Array(16))
      const key = await deriveKey(TEST_PASSWORD, salt)
      const encrypted = await encryptMnemonic(TEST_MNEMONIC, key)
      expect(typeof encrypted).toBe("string")
      expect(encrypted).not.toBe(TEST_MNEMONIC)

      const decrypted = await decryptMnemonic(encrypted, key)
      expect(decrypted).toBe(TEST_MNEMONIC)
    })

    it("throws on decrypt with wrong key", async () => {
      const salt = crypto.getRandomValues(new Uint8Array(16))
      const correctKey = await deriveKey(TEST_PASSWORD, salt)
      const wrongKey = await deriveKey("wrong-password", salt)
      const encrypted = await encryptMnemonic(TEST_MNEMONIC, correctKey)

      await expect(decryptMnemonic(encrypted, wrongKey)).rejects.toThrow()
    })

    it("produces different ciphertext each time (unique IV)", async () => {
      const salt = crypto.getRandomValues(new Uint8Array(16))
      const key = await deriveKey(TEST_PASSWORD, salt)
      const encrypted1 = await encryptMnemonic(TEST_MNEMONIC, key)
      const encrypted2 = await encryptMnemonic(TEST_MNEMONIC, key)
      expect(encrypted1).not.toBe(encrypted2)
    })
  })

  describe("exportKeyMaterial / importKeyMaterial", () => {
    it("roundtrips key material through base64", async () => {
      const salt = crypto.getRandomValues(new Uint8Array(16))
      const originalKey = await deriveKey(TEST_PASSWORD, salt)
      const exported = await exportKeyMaterial(originalKey)
      expect(typeof exported).toBe("string")

      const importedKey = await importKeyMaterial(exported)
      expect(importedKey).toBeInstanceOf(CryptoKey)

      const encrypted = await encryptMnemonic(TEST_MNEMONIC, originalKey)
      const decrypted = await decryptMnemonic(encrypted, importedKey)
      expect(decrypted).toBe(TEST_MNEMONIC)
    })
  })

  describe("session key storage", () => {
    beforeEach(() => {
      sessionStorage.clear()
    })

    it("stores and retrieves session key", async () => {
      const salt = crypto.getRandomValues(new Uint8Array(16))
      const key = await deriveKey(TEST_PASSWORD, salt)
      const exported = await exportKeyMaterial(key)

      storeSessionKey(exported)
      expect(getSessionKey()).toBe(exported)
    })

    it("returns null when no session key stored", () => {
      expect(getSessionKey()).toBeNull()
    })

    it("clears session key", async () => {
      storeSessionKey("test-key-material")
      clearSessionKey()
      expect(getSessionKey()).toBeNull()
    })
  })
})
