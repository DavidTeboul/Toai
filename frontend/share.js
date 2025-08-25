"use client"

import React, { useEffect, useState, useRef } from "react"
import {
  Button,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  LinearProgress,
  Box,
  Grid,
  Paper,
  TextField,
  IconButton
} from "@mui/material"
import {
  CloudUpload as UploadIcon,
  CloudDownload as DownloadIcon,
  Visibility as EyeIcon
} from "@mui/icons-material"
import AIChatBot from "./compoments/AIChatBot"

function SharePage() {
  const [sharedFiles, setSharedFiles] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [status, setStatus] = useState("Initializing...")
  const [file, setFile] = useState(null)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadError, setUploadError] = useState(null)
  const [conversationContent, setConversationContent] = useState(null)
  const [openPopup, setOpenPopup] = useState(false)
  const [popupContent, setPopupContent] = useState({ title: "", content: "", actionText: "Close" })
  const [extractedContent, setExtractedContent] = useState(null);

  const fileInputRef = useRef(null)

  const showPopup = (title, content, actionText = "Close") => {
    setPopupContent({ title, content, actionText })
    setOpenPopup(true)
  }

  const closePopup = () => {
    setOpenPopup(false)
  }

  async function loadJSZip() {
    if (window.JSZip) return window.JSZip
    const script = document.createElement("script")
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"
    document.head.appendChild(script)
    return new Promise((resolve, reject) => {
      script.onload = () => resolve(window.JSZip)
      script.onerror = () => reject(new Error("Failed to load JSZip"))
    })
  }

  const handleFileUpload = async () => {
    if (!file) {
      setUploadError("Please select a file.")
      return
    }
    if (file.type !== "text/plain" && file.type !== "application/zip") {
      setUploadError("Only .txt or .zip files are supported.")
      return
    }

    setUploadError("")
    setUploadProgress(20)

    try {
      if (file.type === "text/plain") {
        const reader = new FileReader()
        reader.onload = (e) => {
          const text = e.target.result
          setUploadProgress(80)
          setConversationContent({
            filename: file.name,
            content: text,
            triggerChat: true
          })
          setUploadProgress(100)
          showPopup(
            "🚀 Fichier chargé avec succès!",
            `Le fichier <strong>${file.name}</strong> a été importé. L'assistant IA va maintenant analyser votre conversation.`,
            "Commencer l'analyse"
          )
        }
        reader.onerror = () => setUploadError("Error reading the file.")
        reader.readAsText(file)
      } else {
        setUploadError("ZIP upload non supporté depuis cet écran.")
        setUploadProgress(0)
      }
    } catch (error) {
      console.error("An error occurred during file upload:", error)
      setUploadError("An error occurred during upload.")
    } finally {
      setTimeout(() => setUploadProgress(0), 1000)
    }
  }

  async function extractZipContent(base64String) {
    try {
      setIsLoading(true);
      setStatus("Extracting ZIP contents...");
      showPopup("Processing", "Extracting ZIP contents, please wait...");
      console.log("Starting ZIP extraction process.");

      const base64Data = base64String.split(",")[1] || base64String;
      console.log("Base64 data extracted.");

      const binaryData = atob(base64Data);
      console.log("Binary data converted from base64.");

      const arrayBuffer = new Uint8Array(binaryData.length);
      for (let i = 0; i < binaryData.length; i++) {
        arrayBuffer[i] = binaryData.charCodeAt(i);
      }
      console.log("ArrayBuffer created from binary data.");

      const JSZip = await loadJSZip();
      console.log("JSZip library loaded.");
      const zip = await JSZip.loadAsync(arrayBuffer);
      console.log("ZIP file loaded successfully.");

      const fileList = [];
      zip.forEach((relativePath, file) => {
        if (!file.dir) {
          fileList.push({
            name: relativePath,
            file: file,
          });
        }
      });
      console.log("Files found in ZIP:", fileList.map(f => f.name));


      if (fileList.length === 0) {
        setStatus("ZIP archive is empty");
        showPopup("Empty Archive", "The ZIP archive is empty. Please try a different file.", "Dismiss");
        console.log("ZIP archive is empty.");
        return;
      }

      const textFile = fileList.find(
        (f) => f.name.endsWith(".txt") || f.name.endsWith(".text") || f.name.endsWith(".json"),
      );
      console.log("Identified text file:", textFile ? textFile.name : "None");

      if (textFile) {
        
        const content = await textFile.file.async("text");
        setExtractedContent({
          filename: textFile.name,
          content: content,
        });
        setConversationContent({
          filename: textFile.name,
          content: content,
          triggerChat: true
        });
        setStatus(`Extracted content from ${textFile.name}`);
        closePopup();
        showPopup("Extraction Complete", `Successfully extracted <strong>${textFile.name}</strong> from ZIP archive. AI analysis ready.`, "Start Analysis");
        console.log(`Content extracted from ${textFile.name}. Setting conversation content.`);
      } else {
        setStatus("No text files found in the ZIP archive");
        showPopup("No Text Files", "No text files were found in the ZIP archive. Please try a different file.", "Dismiss");
        console.log("No text files found in the ZIP archive.");
      }
    } catch (error) {
      console.error("Error processing ZIP file:", error);
      setStatus(`Error: ${error.message}`);
      showPopup("Extraction Error", `Error processing ZIP file: ${error.message}`, "Dismiss");
    } finally {
      setIsLoading(false);
      console.log("ZIP extraction process finished.");
    }
  }

  useEffect(() => {
    console.log("SharePage: Component mounted");
    setStatus("Checking for shared files...");

    const handleReceivedFiles = async (filesMetadata) => {
      console.log("handleReceivedFiles called with:", filesMetadata);

      try {
        setStatus(`Processing ${filesMetadata.length} files...`);

        if (!filesMetadata || filesMetadata.length === 0) {
          console.log("No files metadata received.");
          setStatus("No files were shared");
          setIsLoading(false);
          return;
        }

        const filesWithBlobs = await Promise.all(
          filesMetadata.map(async (file, index) => {
            try {
              console.log(`Fetching file [${index}] - ${file.name}`, file);
              const response = await fetch(file.url);
              if (!response.ok) throw new Error(`Failed to fetch file: ${response.status}`);
              const blob = await response.blob();

              console.log(`Fetched blob for ${file.name}`, blob);
              setStatus(`Extracting contents from ${file.name}...`);

              return { ...file, blob };
            } catch (error) {
              console.error(`Error fetching file ${file.name}:`, error);
              return { ...file, error: error.message };
            }
          })
        );

        console.log("All files processed:", filesWithBlobs);
        setSharedFiles(filesWithBlobs);
        setStatus("Files ready");

        if (filesWithBlobs.length > 0) {
          showPopup("Files Ready", `${filesWithBlobs.length} file(s) have been shared and are ready to process.`, "View Files");
        }
      } catch (error) {
        console.error("Error handling received files:", error);
        setStatus(`Error: ${error.message}`);
        showPopup("Error", `Error handling received files: ${error.message}`, "Retry");
      } finally {
        setIsLoading(false);
      }
    };

    const checkForPendingSharedFiles = async () => {
      console.log("Checking cache for pending shared files...");

      try {
        const cache = await caches.open("shared-files-cache");
        const metadataResponse = await cache.match("/shared-files-metadata");

        if (metadataResponse) {
          const metadataJson = await metadataResponse.json();
          console.log("Found metadata in cache:", metadataJson);
          cache.delete("/shared-files-metadata");

          if (metadataJson.length > 0) {
            console.log("Processing pending shared files from cache...");
            handleReceivedFiles(metadataJson);
            return;
          }
        }

        console.log("No pending files found in cache.");
        setStatus("Waiting for files...");
        setIsLoading(false);
      } catch (error) {
        console.error("Error checking cache:", error);
        setStatus(`Error: ${error.message}`);
        setIsLoading(false);
      }
    };

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.ready
        .then((registration) => {
          console.log("Service worker ready:", registration);

          navigator.serviceWorker.addEventListener("message", (event) => {
            console.log("Message from service worker:", event.data);

            if (event.data?.type === "FILES_RECEIVED") {
              console.log("FILES_RECEIVED event triggered.");
              handleReceivedFiles(event.data.files);
            }
          });
        })
        .catch((error) => {
          console.error("Service worker error:", error);
          setStatus(`Service worker error: ${error.message}`);
        });

      checkForPendingSharedFiles();
    } else {
      console.warn("Service worker not supported.");
    }
  }, []);
  
 const zipFiles = sharedFiles.filter((file) => file.type === "application/zip");

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "white" }}>
      <main style={{ maxWidth: "1024px", margin: "0 auto", padding: "4rem 1rem" }}>
        <div style={{ textAlign: "center", marginBottom: "4rem" }}>
          <h1 style={{ fontSize: "3rem", fontWeight: "bold", color: "#111827", marginBottom: "1.5rem" }}>
            Analyse tes conversations WhatsApp avec l'IA
          </h1>
          <p style={{ fontSize: "1.25rem", color: "#6b7280" }}>
            Télécharge ton historique de conversation et obtiens des insights personnalisés
          </p>
        </div>

        {isLoading && (
          <div style={{ textAlign: "center", margin: "2rem 0" }}>
            <Typography variant="body1" color="primary">{status}</Typography>
            <LinearProgress style={{ marginTop: "1rem" }} />
          </div>
        )}

        <div
          style={{
            border: "2px dashed #d1d5db",
            backgroundColor: "#f9fafb",
            borderRadius: "0.5rem",
            padding: "4rem",
            textAlign: "center",
          }}
        >
          <button
            onClick={() => fileInputRef.current?.click()}
            style={{
              backgroundColor: "#2563eb",
              color: "white",
              border: "none",
              padding: "0.75rem 2rem",
              fontSize: "1.125rem",
              fontWeight: "500",
              borderRadius: "0.5rem",
              cursor: "pointer",
              marginBottom: "1rem",
            }}
          >
            Choisir un fichier WhatsApp
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.zip"
            onChange={(e) => setFile(e.target.files[0])}
            style={{ display: "none" }}
          />

          <Box mt={3}>
            <TextField
              value={file ? file.name : ""}
              disabled
              fullWidth
              variant="outlined"
              helperText={uploadError || "Only .txt or .zip files are supported"}
              error={!!uploadError}
            />
            {uploadProgress > 0 && (
              <Box mt={2}>
                <LinearProgress variant="determinate" value={uploadProgress} />
              </Box>
            )}
            <Button
              variant="contained"
              color="primary"
              startIcon={<UploadIcon />}
              onClick={handleFileUpload}
              size="large"
              style={{ marginTop: "1rem" }}
            >
              Upload WhatsApp File
            </Button>
          </Box>
        </div>

        {sharedFiles.length > 0 && (
          <Box mt={4}>
            <Typography variant="h6">Shared Files</Typography>
            <Grid container spacing={2}>
              {sharedFiles.map((file, index) => (
                <Grid item xs={12} key={index}>
                  <Paper elevation={2} className="p-3">
                    <Box display="flex" justifyContent="space-between" alignItems="center">
                      <Box>
                        <Typography variant="subtitle1">{file.name}</Typography>
                        <Typography variant="caption" color="textSecondary">
                          {(file.blob?.size / 1024).toFixed(2)} KB
                        </Typography>
                      </Box>
                          <Box>
                                        {zipFiles.length > 0 ? (
                                          <Grid container spacing={2}>
                                            {zipFiles.map((file, index) => (
                                              <Grid item xs={12} key={index}>
                                                <Paper elevation={2} className="p-3">
                                                  <Box display="flex" justifyContent="space-between" alignItems="center">
                                                    <Box>
                                                      <Typography variant="h6">{file.name}</Typography>
                                                      <Typography variant="body2" color="textSecondary">
                                                        {(file.size / 1024).toFixed(2)} KB
                                                      </Typography>
                                                    </Box>
                                                    <Box>
                                                    
                                                      <IconButton
                                                        color="primary"
                                                        onClick={() => extractZipContent(file.content)}
                                                        title="Extract Contents"
                                                      >
                                                        <EyeIcon />
                                                      </IconButton>
                                                    </Box>
                                                  </Box>
                                                </Paper>
                                              </Grid>
                                            ))}
                                          </Grid>
                                        ) : (
                                          <Box textAlign="center" py={5}>
                                            <Typography color="textSecondary">No ZIP files available.</Typography>
                                          </Box>
                                        )}
                                      </Box>
                    </Box>
                  </Paper>
                </Grid>
              ))}
            </Grid>
          </Box>
        )}
      </main>

      <Dialog open={openPopup} onClose={closePopup} maxWidth="sm" fullWidth>
        <DialogTitle>{popupContent.title}</DialogTitle>
        <DialogContent>
          <Typography dangerouslySetInnerHTML={{ __html: popupContent.content }} />
        </DialogContent>
        <DialogActions>
          <Button onClick={closePopup} color="primary" variant="contained">
            {popupContent.actionText}
          </Button>
        </DialogActions>
      </Dialog>

      <AIChatBot conversationContent={conversationContent} />
    </div>
  )
}

export default SharePage