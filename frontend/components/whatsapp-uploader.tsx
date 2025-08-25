"use client"

import { useState, useRef } from "react"
import { Upload, X, FileText, Loader2, CheckCircle, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"

interface WhatsAppUploaderProps {
  onClose: () => void
  onContentReady: (content: any) => void
}

export default function WhatsAppUploader({ onClose, onContentReady }: WhatsAppUploaderProps) {
  const [file, setFile] = useState<File | null>(null)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadError, setUploadError] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)
  const [uploadComplete, setUploadComplete] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile)
    setUploadError("")
    setUploadComplete(false)
  }

  const handleUpload = async () => {
    if (!file) {
      setUploadError("Veuillez sélectionner un fichier.")
      return
    }

    if (file.type !== "text/plain" && file.type !== "application/zip") {
      setUploadError("Seuls les fichiers .txt et .zip sont supportés.")
      return
    }

    setIsProcessing(true)
    setUploadProgress(0)
    setUploadError("")

    try {
      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => {
          if (prev >= 90) {
            clearInterval(progressInterval)
            return 90
          }
          return prev + 10
        })
      }, 200)

      if (file.type === "text/plain") {
        const reader = new FileReader()
        reader.onload = (e) => {
          const text = e.target?.result as string
          setUploadProgress(100)
          setUploadComplete(true)

          setTimeout(() => {
            onContentReady({
              filename: file.name,
              content: text,
              triggerChat: true,
            })
            onClose()
          }, 1000)
        }
        reader.onerror = () => {
          setUploadError("Erreur lors de la lecture du fichier.")
          setIsProcessing(false)
        }
        reader.readAsText(file)
      } else {
        setUploadError("Le traitement des fichiers ZIP n'est pas encore implémenté.")
        setIsProcessing(false)
      }
    } catch (error) {
      console.error("Erreur d'upload:", error)
      setUploadError("Une erreur s'est produite lors de l'upload.")
      setIsProcessing(false)
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-2xl bg-gray-900 border-gray-700 text-white">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-2xl">Upload your conversation</CardTitle>
            <CardDescription className="text-gray-400">
              Import your WhatsApp history to start the analysis
            </CardDescription>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="w-5 h-5" />
          </Button>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Upload Area */}
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-all duration-300 ${
              file ? "border-blue-500 bg-blue-500/10" : "border-gray-600 hover:border-gray-500 bg-gray-800/50"
            }`}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              const droppedFile = e.dataTransfer.files[0]
              if (droppedFile) handleFileSelect(droppedFile)
            }}
          >
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 bg-gray-700 rounded-full flex items-center justify-center">
                <Upload className="w-8 h-8 text-gray-400" />
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-2">
                  {file ? "File selected" : "Drag and drop your file here"}
                </h3>
                <p className="text-gray-400 mb-4">or click to browse your files</p>

                <Button
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  className="border-gray-600 text-gray-300 hover:bg-gray-800"
                >
                  <FileText className="w-4 h-4 mr-2" />
                  Choose a file
                </Button>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.zip"
              onChange={(e) => {
                const selectedFile = e.target.files?.[0]
                if (selectedFile) handleFileSelect(selectedFile)
              }}
              className="hidden"
            />
          </div>

          {/* File Info */}
          {file && (
            <Card className="bg-gray-800 border-gray-700">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-600/20 rounded-lg flex items-center justify-center">
                      <FileText className="w-5 h-5 text-blue-400" />
                    </div>
                    <div>
                      <p className="font-medium text-white">{file.name}</p>
                      <p className="text-sm text-gray-400">{formatFileSize(file.size)}</p>
                    </div>
                  </div>
                  <Badge variant="secondary" className="bg-green-600/20 text-green-400">
                    Prêt
                  </Badge>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Progress */}
          {isProcessing && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-400">
                  {uploadComplete ? "Traitement terminé" : "Traitement en cours..."}
                </span>
                <span className="text-sm text-gray-400">{uploadProgress}%</span>
              </div>
              <Progress value={uploadProgress} className="bg-gray-700" />
              {uploadComplete && (
                <div className="flex items-center gap-2 text-green-400">
                  <CheckCircle className="w-4 h-4" />
                  <span className="text-sm">File processed successfully!</span>
                </div>
              )}
            </div>
          )}

          {/* Error */}
          {uploadError && (
            <Alert className="border-red-600 bg-red-600/10">
              <AlertCircle className="w-4 h-4 text-red-400" />
              <AlertDescription className="text-red-400">{uploadError}</AlertDescription>
            </Alert>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <Button
              onClick={handleUpload}
              disabled={!file || isProcessing}
              className="flex-1 bg-blue-600 hover:bg-blue-700"
            >
               {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-2" />
                  Analyze Conversation
                </>
              )}
            </Button>
            <Button
              variant="outline"
              onClick={onClose}
              className="border-gray-600 text-gray-300 hover:bg-gray-800 bg-transparent"
            >
              Annuler
            </Button>
          </div>

          {/* Supported formats */}
          <div className="text-center text-sm text-gray-500">Supported formats: .txt, .zip • Max size: 10MB</div>
        </CardContent>
      </Card>
    </div>
  )
}
