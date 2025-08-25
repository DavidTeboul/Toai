"use client"

import { useState, useEffect, useRef } from "react"

// Déclaration de types pour JSZip
declare global {
  interface Window {
    JSZip: any;
  }
}
import { Upload, MessageSquare, FileText, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import WhatsAppUploader from "@/components/whatsapp-uploader"
import AIChatBot from "@/components/ai-chatbot"

export default function HomePage() {
  const [conversationContent, setConversationContent] = useState<ConversationContent | null>(null)
  const [showUploader, setShowUploader] = useState<boolean>(false)
  const [sharedFiles, setSharedFiles] = useState<FileMetadata[]>([])
  const [isProcessingSharedFiles, setIsProcessingSharedFiles] = useState<boolean>(false)
  const [serviceWorkerStatus, setServiceWorkerStatus] = useState<string>("Initializing...")

 const features = [
    {
      icon: MessageSquare,
      title: "Conversation Analysis",
      description: "Analyze your WhatsApp conversations with AI to gain valuable insights",
    },
    {
      icon: FileText,
      title: "Contract Generation",
      description: "Automatically create contracts based on your discussions",
    },
    {
      icon: Sparkles,
      title: "Intelligent Insights",
      description: "Discover trends, sentiments, and key points from your exchanges",
    },
  ]

  // Fonction pour charger JSZip dynamiquement
  async function loadJSZip(): Promise<any> {
    if (window.JSZip) return window.JSZip
    const script = document.createElement("script")
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"
    document.head.appendChild(script)
    return new Promise((resolve, reject) => {
      script.onload = () => resolve(window.JSZip)
      script.onerror = () => reject(new Error("Failed to load JSZip"))
    })
  }

  // Fonction pour extraire le contenu ZIP
  async function extractZipContent(base64String: string, filename: string) {
    try {
      setIsProcessingSharedFiles(true)
      setServiceWorkerStatus("Extracting ZIP contents...")
      console.log("Starting ZIP extraction process for:", filename)

      const base64Data = base64String.split(",")[1] || base64String
      const binaryData = atob(base64Data)
      const arrayBuffer = new Uint8Array(binaryData.length)
      
      for (let i = 0; i < binaryData.length; i++) {
        arrayBuffer[i] = binaryData.charCodeAt(i)
      }

      const JSZip = await loadJSZip()
      const zip = await JSZip.loadAsync(arrayBuffer)

      const fileList: ZipFileEntry[] = []
      zip.forEach((relativePath: string, file: any) => {
        if (!file.dir) {
          fileList.push({
            name: relativePath,
            file: file,
          })
        }
      })

      console.log("Files found in ZIP:", fileList.map(f => f.name))

      if (fileList.length === 0) {
        setServiceWorkerStatus("ZIP archive is empty")
        console.log("ZIP archive is empty.")
        return
      }

      const textFile = fileList.find(
        (f: ZipFileEntry) => f.name.endsWith(".txt") || f.name.endsWith(".text") || f.name.endsWith(".json")
      )

      if (textFile) {
        const content = await textFile.file.async("text")
        
        // Auto-trigger conversation analysis
        setConversationContent({
          filename: textFile.name,
          content: content,
          triggerChat: true
        })
        
        setServiceWorkerStatus(`Successfully extracted and loaded ${textFile.name}`)
        console.log(`Content extracted from ${textFile.name}. Auto-triggering AI analysis.`)
      } else {
        setServiceWorkerStatus("No text files found in the ZIP archive")
        console.log("No text files found in the ZIP archive.")
      }
    } catch (error) {
      console.error("Error processing ZIP file:", error)
      setServiceWorkerStatus(`Error: ${(error as Error).message}`)
    } finally {
      setIsProcessingSharedFiles(false)
    }
  }

  // Fonction pour traiter un fichier texte
  const processTextFile = async (file: FileMetadata): Promise<void> => {
    try {
      const reader = new FileReader()
      reader.onload = (e: ProgressEvent<FileReader>) => {
        const text = e.target?.result as string
        
        // Auto-trigger conversation analysis
        setConversationContent({
          filename: file.name,
          content: text,
          triggerChat: true
        })
        
        setServiceWorkerStatus(`Successfully loaded ${file.name}`)
        console.log(`Text file ${file.name} loaded. Auto-triggering AI analysis.`)
      }
      reader.onerror = () => {
        setServiceWorkerStatus("Error reading the file.")
      }
      if (file.blob) {
        reader.readAsText(file.blob)
      }
    } catch (error) {
      console.error("Error processing text file:", error)
      setServiceWorkerStatus(`Error: ${(error as Error).message}`)
    }
  }

  // Fonction pour gérer les fichiers reçus
  const handleReceivedFiles = async (filesMetadata: FileMetadata[]): Promise<void> => {
    console.log("handleReceivedFiles called with:", filesMetadata)

    try {
      setIsProcessingSharedFiles(true)
      setServiceWorkerStatus(`Processing ${filesMetadata.length} files...`)

      if (!filesMetadata || filesMetadata.length === 0) {
        console.log("No files metadata received.")
        setServiceWorkerStatus("No files were shared")
        return
      }

      const filesWithBlobs: FileMetadata[] = await Promise.all(
        filesMetadata.map(async (file: FileMetadata, index: number): Promise<FileMetadata> => {
          try {
            console.log(`Fetching file [${index}] - ${file.name}`, file)
            const response = await fetch(file.url)
            if (!response.ok) throw new Error(`Failed to fetch file: ${response.status}`)
            const blob = await response.blob()

            console.log(`Fetched blob for ${file.name}`, blob)
            return { ...file, blob }
          } catch (error) {
            console.error(`Error fetching file ${file.name}:`, error)
            return { ...file, error: (error as Error).message }
          }
        })
      )

      console.log("All files processed:", filesWithBlobs)
      setSharedFiles(filesWithBlobs)

      // Auto-process le premier fichier
      if (filesWithBlobs.length > 0) {
        const firstFile = filesWithBlobs[1]
        
        if (firstFile.type === "application/zip") {
          // Convertir le blob en base64 pour l'extraction ZIP
          const reader = new FileReader()
          reader.onload = (e: ProgressEvent<FileReader>) => {
            const result = e.target?.result as string
            extractZipContent(result, firstFile.name)
          }
          if (firstFile.blob) {
            reader.readAsDataURL(firstFile.blob)
          }
        } else if (firstFile.type === "text/plain") {
          await processTextFile(firstFile)
        } else {
          setServiceWorkerStatus(`Unsupported file type: ${firstFile.type}`)
        }
      }
    } catch (error) {
      console.error("Error handling received files:", error)
      setServiceWorkerStatus(`Error: ${(error as Error).message}`)
    } finally {
      setIsProcessingSharedFiles(false)
    }
  }

  // Fonction pour vérifier les fichiers en cache
  const checkForPendingSharedFiles = async (): Promise<void> => {
    console.log("Checking cache for pending shared files...")

    try {
      const cache = await caches.open("shared-files-cache")
      const metadataResponse = await cache.match("/shared-files-metadata")

      if (metadataResponse) {
        const metadataJson: FileMetadata[] = await metadataResponse.json()
        console.log("Found metadata in cache:", metadataJson)
        await cache.delete("/shared-files-metadata")

        if (metadataJson.length > 0) {
          console.log("Processing pending shared files from cache...")
          await handleReceivedFiles(metadataJson)
          return
        }
      }

      console.log("No pending files found in cache.")
      setServiceWorkerStatus("Ready - Waiting for files...")
    } catch (error) {
      console.error("Error checking cache:", error)
      setServiceWorkerStatus(`Error: ${(error as Error).message}`)
    }
  }

  // useEffect pour initialiser le service worker
  useEffect(() => {
    console.log("HomePage: Component mounted - Setting up service worker")
    setServiceWorkerStatus("Checking for shared files...")

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.ready
        .then((registration: ServiceWorkerRegistration) => {
          console.log("Service worker ready:", registration)

          // Écouter les messages du service worker
          navigator.serviceWorker.addEventListener("message", (event: MessageEvent) => {
            console.log("Message from service worker:", event.data)

            if (event.data?.type === "FILES_RECEIVED") {
              console.log("FILES_RECEIVED event triggered.")
              handleReceivedFiles(event.data.files)
            }
          })

          // Vérifier les fichiers en cache
          checkForPendingSharedFiles()
        })
        .catch((error: Error) => {
          console.error("Service worker error:", error)
          setServiceWorkerStatus(`Service worker error: ${error.message}`)
        })
    } else {
      console.warn("Service worker not supported.")
      setServiceWorkerStatus("Service worker not supported")
    }
  }, [])

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white">
      {/* Hero Section */}
      <div className="container mx-auto px-4 py-16">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 bg-gray-800/50 border border-gray-700 rounded-full px-4 py-2 mb-6">
            <Sparkles className="w-4 h-4 text-blue-400" />
            <span className="text-sm text-gray-300">Powered by AI</span>
          </div>

          <h1 className="text-5xl md:text-7xl font-bold mb-6 bg-gradient-to-r from-white via-gray-200 to-gray-400 bg-clip-text text-transparent">
            Analyze your conversations
            <br />
             <span className="text-blue-400">with AI</span>
          </h1>

          <p className="text-xl text-gray-400 mb-8 max-w-2xl mx-auto">
            Upload your WhatsApp history and get personalized insights, intelligent summaries, and more.
          </p>

          {/* Status du Service Worker */}
          {(isProcessingSharedFiles || sharedFiles.length > 0) && (
            <div className="mb-6 p-4 bg-gray-800/50 border border-gray-700 rounded-lg">
              <p className="text-sm text-gray-300">
                {isProcessingSharedFiles ? (
                  <>
                    <span className="inline-block w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin mr-2"></span>
                    {serviceWorkerStatus}
                  </>
                ) : (
                  serviceWorkerStatus
                )}
              </p>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              size="lg"
              onClick={() => setShowUploader(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 text-lg"
              disabled={isProcessingSharedFiles}
            >
              <Upload className="w-5 h-5 mr-2" />
              {isProcessingSharedFiles ? "Processing..." : "Start Analysis"}
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="border-gray-600 text-gray-300 hover:bg-gray-800 px-8 py-3 text-lg"
            >
              View Demo
            </Button>
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-8 mb-16">
          {features.map((feature, index) => (
            <Card
              key={index}
              className="bg-gray-800/50 border-gray-700 hover:bg-gray-800/70 transition-all duration-300"
            >
              <CardHeader>
                <div className="w-12 h-12 bg-blue-600/20 rounded-lg flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6 text-blue-400" />
                </div>
                <CardTitle className="text-white">{feature.title}</CardTitle>
                <CardDescription className="text-gray-400">{feature.description}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>

        {/* Stats Section */}
         <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          <div>
            <div className="text-3xl font-bold text-blue-400 mb-2">10K+</div>
            <div className="text-gray-400">Conversations analyzed</div>
          </div>
          <div>
            <div className="text-3xl font-bold text-green-400 mb-2">95%</div>
            <div className="text-gray-400">Analysis accuracy</div>
          </div>
          <div>
            <div className="text-3xl font-bold text-purple-400 mb-2">24/7</div>
            <div className="text-gray-400">Availability</div>
          </div>
          <div>
            <div className="text-3xl font-bold text-orange-400 mb-2">5s</div>
            <div className="text-gray-400">Processing time</div>
          </div>
        </div>
      </div>

      {/* Uploader Modal */}
      {showUploader && (
        <WhatsAppUploader onClose={() => setShowUploader(false)} onContentReady={setConversationContent} />
      )}

      {/* AI Chatbot */}
      <AIChatBot conversationContent={conversationContent} onClose={() => setConversationContent(null)} />
    </div>
  )
}