// Enhanced service worker with better debugging for WhatsApp exports
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  console.log("SW: Fetch event:", url.pathname, event.request.method);

  if (event.request.method === "POST" && url.pathname === "/share-handler") {
    console.log("SW: Processing share handler POST");

    event.respondWith(
      (async () => {
        try {
          // Get the data from the submitted form.
          const formData = await event.request.formData();
          console.log("SW: Form data received");

          // ENHANCED DEBUGGING: Log all form data entries with detailed info
          const formDataEntries = Array.from(formData.entries());
          console.log("SW: Total form data entries:", formDataEntries.length);

          formDataEntries.forEach(([key, value], index) => {
            if (value instanceof File) {
              console.log(`SW: Entry ${index} - Field: "${key}", File: "${value.name}", Size: ${value.size}, Type: "${value.type}"`);
            } else {
              console.log(`SW: Entry ${index} - Field: "${key}", Value: "${value}"`);
            }
          });

          // Get the submitted files from expected fields
          const textFiles = formData.getAll("textFiles");
          const zipFiles = formData.getAll("zipFiles");

          console.log("SW: Expected fields - textFiles:", textFiles.length, "zipFiles:", zipFiles.length);

          // ENHANCED: Collect ALL files regardless of field name
          const allFiles = [];

          // Add files from expected fields
          allFiles.push(...textFiles, ...zipFiles);

          // IMPORTANT: Also check for files in ANY field (WhatsApp might use different field names)
          for (const [key, value] of formDataEntries) {
            if (value instanceof File) {
              // Check if this file is already in our collection
              const alreadyExists = allFiles.some(existingFile =>
                existingFile.name === value.name &&
                existingFile.size === value.size
              );

              if (!alreadyExists) {
                console.log(`SW: Found additional file in field '${key}':`, value.name, value.type);
                allFiles.push(value);
              }
            }
          }

          console.log("SW: Total files found:", allFiles.length);

          // ENHANCED: Log details about each file
          allFiles.forEach((file, index) => {
            console.log(`SW: File ${index + 1}:`, {
              name: file.name,
              size: file.size,
              type: file.type,
              lastModified: new Date(file.lastModified).toISOString()
            });
          });

          if (allFiles.length === 0) {
            console.error("SW: NO FILES FOUND! This might be a sharing issue.");
            console.log("SW: Form data debug info:", {
              hasFormData: !!formData,
              entriesCount: formDataEntries.length,
              allKeys: formDataEntries.map(([key]) => key),
              allValues: formDataEntries.map(([_, value]) => value instanceof File ? 'File' : typeof value)
            });

            // Still try to redirect, but log the issue
            return Response.redirect("/", 303);
          }

          // Store files in Cache Storage
          const cache = await caches.open('shared-files-cache');

          // Create file metadata and store files
          const filesMetadata = await Promise.all(allFiles.map(async (file, index) => {
            const fileUrl = `/shared-files/${Date.now()}-${index}-${file.name}`;

            try {
              // Enhanced content reading with better error handling
              const content = await logFileContent(file);
              await cache.put(fileUrl, new Response(file));

              console.log(`SW: Successfully stored file: ${file.name} → ${fileUrl}`);

              return {
                name: file.name,
                size: file.size,
                type: file.type,
                content: content,
                url: fileUrl,
              };
            } catch (error) {
              console.error(`SW: Error processing file ${file.name}:`, error);
              return {
                name: file.name,
                size: file.size,
                type: file.type,
                content: null,
                url: fileUrl,
                error: error.message
              };
            }
          }));

          // Send metadata to the frontend
          console.log("SW: Sending files to frontend:", filesMetadata);
          sendFilesToFrontend(filesMetadata);

          console.log("SW: Redirecting to /");
          return Response.redirect("/", 303);
        } catch (error) {
          console.error("SW: Error processing share:", error);
          return new Response(`Error: ${error.message}`, { status: 500 });
        }
      })()
    );
  }

  // Serve files from cache when requested
  if (url.pathname.startsWith("/shared-files/")) {
    event.respondWith(
      caches.open("shared-files-cache").then(async (cache) => {
        const cachedResponse = await cache.match(event.request);
        if (cachedResponse) {
          console.log("SW: Serving file from cache:", url.pathname);
          return cachedResponse;
        }
        console.log("SW: File not found in cache:", url.pathname);
        return new Response("File not found", { status: 404 });
      })
    );
  }
});

function sendFilesToFrontend(filesMetadata) {
  console.log("SW: Sending", filesMetadata.length, "files to frontend");

  if (filesMetadata.length === 0) {
    console.log("SW: No files to send to frontend");
    return;
  }

  self.clients.matchAll().then((clients) => {
    console.log("SW: Found", clients.length, "clients");
    if (clients.length === 0) {
      console.log("SW: No clients found, storing in cache for later retrieval");
      // Store metadata in a special cache entry that the client can check
      caches.open('shared-files-cache').then(cache => {
        cache.put('/shared-files-metadata', new Response(JSON.stringify(filesMetadata), {
          headers: {
            'Content-Type': 'application/json'
          }
        }));
        console.log("SW: Stored metadata in cache for later retrieval");
      });
    } else {
      clients.forEach((client) => {
        console.log("SW: Sending message to client:", client.id);
        client.postMessage({
          type: "FILES_RECEIVED",
          files: filesMetadata
        });
      });
    }
  }).catch(error => {
    console.error("SW: Error in clients.matchAll():", error);
  });
}

async function logFileContent(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (event) => {
      console.log(`SW: Successfully read ${file.name} (${file.size} bytes)`);
      resolve(event.target.result);
    };

    reader.onerror = (error) => {
      console.error(`SW: Error reading ${file.name}:`, error);
      reject(error);
    };

    // Enhanced file type detection for WhatsApp exports
    if (file.type === 'text/plain' ||
      file.type === '' || // Sometimes WhatsApp exports have empty MIME type
      file.name.toLowerCase().endsWith('.txt') ||
      file.name.toLowerCase().includes('whatsapp') ||
      file.name.toLowerCase().includes('chat')) {
      console.log(`SW: Reading ${file.name} as text`);
      reader.readAsText(file);
    } else {
      console.log(`SW: Reading ${file.name} as data URL`);
      reader.readAsDataURL(file);
    }
  });
}