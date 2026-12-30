package com.luleme.android

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties.*
import android.util.AtomicFile
import com.google.gson.Gson
import com.luleme.android.data.RecordRepository
import java.io.File
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec
import org.json.JSONObject

/** One authenticated snapshot. A damaged snapshot must never be treated as a new diary. */
class Vault(private val context: Context) {
    private val file = AtomicFile(File(context.noBackupFilesDir, "forest.v2"))
    private fun key(create: Boolean): SecretKey {
        val ks = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (ks.getKey("forest.v2", null) as? SecretKey)?.let { return it }
        check(create)
        return KeyGenerator.getInstance(KEY_ALGORITHM_AES,"AndroidKeyStore").run {
            init(KeyGenParameterSpec.Builder("forest.v2", PURPOSE_ENCRYPT or PURPOSE_DECRYPT)
                .setBlockModes(BLOCK_MODE_GCM).setEncryptionPaddings(ENCRYPTION_PADDING_NONE).build())
            generateKey()
        }
    }
    private fun read(): String {
        val bytes = file.readFully()
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.DECRYPT_MODE,key(false),GCMParameterSpec(128,bytes,0,12))
        return String(cipher.doFinal(bytes,12,bytes.size-12),Charsets.UTF_8)
    }
    fun write(value: String) {
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE,key(!file.baseFile.exists()))
        val bytes = cipher.iv + cipher.doFinal(value.toByteArray())
        val stream = file.startWrite()
        try {
            stream.write(bytes)
            file.finishWrite(stream)
        } catch(e:Exception) {
            file.failWrite(stream)
            throw e
        }
        check(read()==value)
    }
    suspend fun open(): String {
        if(file.baseFile.exists()) return read()
        val repo = RecordRepository.getInstance(context)
        val legacy = repo.getAll()
        val initial = Gson().toJson(mapOf("records" to legacy))
        write(initial)
        if(legacy.isNotEmpty()) repo.clearAll()
        return initial
    }
    companion object {
        suspend fun last(context:Context): Long? {
            val vault = Vault(context)
            if(!vault.file.baseFile.exists()) return RecordRepository.getInstance(context).getAll().firstOrNull()?.timestamp
            val rows = JSONObject(vault.read()).getJSONArray("records")
            return (0 until rows.length()).maxOfOrNull { rows.getJSONObject(it).getLong("timestamp") }
        }
    }
}
