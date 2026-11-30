'use client'
import { useState } from 'react'
import { useInstallPrompt } from '../lib/pwa'

const css = `
.btn-instalar{display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border:0;border-radius:999px;background:#25D366;color:#fff;font:800 14px Inter,system-ui,sans-serif;cursor:pointer;white-space:nowrap;box-shadow:0 4px 16px rgba(0,0,0,.35)}
.btn-instalar:active{transform:scale(.97)}
.btn-instalar.fantasma{background:transparent;color:#7cc4ff;border:1px solid #7cc4ff;box-shadow:none}
.dica-instalar{margin-top:8px;padding:12px 14px;border-radius:12px;background:#1E1E1E;border:1px solid #333;color:#eee;font:500 13px/1.45 Inter,system-ui,sans-serif;max-width:300px}
.dica-instalar b{display:block;margin-bottom:4px;font-size:14px}
.dica-instalar ol{margin:0;padding-left:18px}
.dica-instalar .fechar{margin-top:8px;background:transparent;color:#7cc4ff;border:0;padding:0;font:700 13px Inter,sans-serif;cursor:pointer}
`

/**
 * Botão "Instalar app". Só aparece quando o navegador permite instalar.
 * No iPhone/iPad, que não tem botão de instalar, mostra o passo a passo.
 *
 * flutuante – versão pequena, para a tela da TV (canto, some sozinha)
 */
export default function InstallButton({ flutuante = false }) {
  const { podeInstalar, instalado, ios, instalar, recusar } = useInstallPrompt()
  const [dica, setDica] = useState(false)
  const [escondido, setEscondido] = useState(false)

  if (instalado || escondido || !podeInstalar) return null

  return (
    <div className="instalar-wrap" onClick={(e) => e.stopPropagation()}>
      <style>{css}</style>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <button
          type="button"
          className={`btn-instalar${flutuante ? ' fantasma' : ''}`}
          onClick={() => (ios ? setDica(true) : instalar())}
        >
          📱 Instalar app
        </button>
        {flutuante && (
          <button type="button" className="btn-instalar fantasma" onClick={() => { recusar(); setEscondido(true) }}>
            ✕
          </button>
        )}
      </div>
      {ios && dica && (
        <div className="dica-instalar">
          <b>Instalar no iPhone / iPad</b>
          <ol>
            <li>Toque em <b>Compartilhar</b> (ícone ⬆️ do navegador)</li>
            <li>Role e toque em <b>Adicionar à Tela de Início</b></li>
            <li>Toque em <b>Adicionar</b></li>
          </ol>
          <button type="button" className="fechar" onClick={() => setDica(false)}>Fechar</button>
        </div>
      )}
    </div>
  )
}
