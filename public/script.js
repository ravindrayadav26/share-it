window.addEventListener("DOMContentLoaded", () => {
  const fileListElement = document.getElementById("fileList");
  const errorElement = document.getElementById("errorMessage");
  const headingElement = document.querySelector("h1");
  const fileUploadInput = document.getElementById("fileUpload");
  const uploadForm = document.querySelector(".upload-btn-wrapper");
  const progressBarContainer = document.getElementById("progressBarContainer");
  const progressBar = document.getElementById("progressBar");

  uploadForm.querySelector(".btn").addEventListener("click", () => {
    fileUploadInput.click();
  });

  fileUploadInput.addEventListener("change", (event) => {
    const files = event.target.files;
    if (files.length === 0) return;

    const formData = new FormData();
    for (const file of files) {
      formData.append("files", file);
    }

    const xhr = new XMLHttpRequest();

    xhr.upload.addEventListener("progress", (e) => {
      if (e.lengthComputable) {
        const percentage = Math.round((e.loaded / e.total) * 100);
        progressBar.style.width = percentage + "%";
        progressBar.textContent = percentage + "%";
      }
    });

    xhr.addEventListener("load", () => {
      progressBar.textContent = "Complete!";
      progressBar.style.backgroundColor = "#4caf50";

      setTimeout(() => {
        fetchFiles(window.location.pathname);
        progressBarContainer.style.display = "none";
      }, 1000);
    });

    xhr.addEventListener("error", () => {
      alert("Upload failed. Please check the console.");
      progressBar.textContent = "Error!";
      progressBar.style.backgroundColor = "#f44336";
    });

    xhr.open("POST", "/api/upload", true);

    progressBar.style.width = "0%";
    progressBar.textContent = "0%";
    progressBar.style.backgroundColor = "#2196F3";
    progressBarContainer.style.display = "block";
    xhr.send(formData);
  });

  function getIconClass(item) {
    if (item.type === "directory") return "fa-solid fa-folder";
    const extension = item.name.split(".").pop().toLowerCase();
    switch (extension) {
      // code files
      case "js":
      case "json":
      case "html":
      case "css":
      case "md":
      case "xml":
      case "cpp":
      case "c":
      case "h":
      case "py":
      case "java":
      case "rb":
      case "go":
        return "fa-solid fa-file-code";
      // image files
      case "png":
      case "jpg":
      case "jpeg":
      case "gif":
      case "svg":
        return "fa-solid fa-file-image";
      // archive files
      case "zip":
      case "rar":
      case "gz":
      case "tar":
        return "fa-solid fa-file-zipper";
      // audio files
      case "mp3":
      case "wav":
      case "ogg":
      case "aac":
        return "fa-solid fa-file-audio";
      // video files
      case "mp4":
      case "mov":
      case "avi":
      case "mkv":
      case "webm":
        return "fa-solid fa-file-video";
      // document files
      case "pdf":
        return "fa-solid fa-file-pdf";
      case "doc":
      case "docx":
      case "txt":
        return "fa-solid fa-file-word";
      default:
        return "fa-solid fa-file";
    }
  }

  function fetchFiles(path) {
    headingElement.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Loading...`;
    fileListElement.innerHTML = "";
    errorElement.textContent = "";

    fetch(`/api/files${path}`)
      .then((response) => response.json())
      .then((data) => {
        const displayPath =
          data.currentPath === "/" ? data.directoryName : data.currentPath;
        headingElement.innerHTML = `📁 Files in <strong>${displayPath}</strong>`;

        if (data.items.length === 0) {
          fileListElement.innerHTML = "<li>No items found.</li>";
          return;
        }

        if (data.currentPath !== "/") {
          const parentPath =
            data.currentPath.substring(0, data.currentPath.lastIndexOf("/")) ||
            "/";
          const li = createListItem(
            { name: "../", type: "directory" },
            parentPath,
          );
          fileListElement.appendChild(li);
        }

        data.items.forEach((item) => {
          const li = createListItem(
            item,
            `${data.currentPath === "/" ? "" : data.currentPath}/${item.name}`,
          );
          fileListElement.appendChild(li);
        });
      })
      .catch((error) => {
        console.error("Error fetching files:", error);
        headingElement.textContent = "Error";
        errorElement.textContent = "Failed to load files.";
      });
  }

  function createListItem(item, fullPath) {
    const li = document.createElement("li");

    const mainIcon = document.createElement("i");
    mainIcon.className = `${getIconClass(item)} main-icon`;

    const textSpan = document.createElement("span");
    textSpan.className = "filename";
    textSpan.textContent = item.name;
    textSpan.title = item.name;

    li.appendChild(mainIcon);
    li.appendChild(textSpan);

    if (item.type === "directory") {
      li.onclick = () => {
        const encodedPath = fullPath
          .split("/")
          .map(encodeURIComponent)
          .join("/");
        window.history.pushState({}, "", encodedPath);
        fetchFiles(encodedPath);
      };
    } else {
      const actionsDiv = document.createElement("div");
      actionsDiv.className = "item-actions";

      const downloadIcon = document.createElement("i");
      downloadIcon.className = "fa-solid fa-download";
      downloadIcon.title = "Download";
      downloadIcon.onclick = (e) => {
        e.stopPropagation();
        window.location.href = `/api/download${fullPath}`;
      };

      actionsDiv.appendChild(downloadIcon);
      li.appendChild(actionsDiv);

      li.onclick = () => {
        window.open(`/api/view${fullPath}`, "_blank");
      };
    }

    return li;
  }

  fetchFiles(window.location.pathname);

  window.onpopstate = () => {
    fetchFiles(window.location.pathname);
  };
});
