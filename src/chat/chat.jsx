import { useState, useRef } from "react";
import { useNavigate, useRevalidator } from "react-router-dom";
import ChatMain from "./components/chat-main";
import { postMessage } from "./functions";
import { useTour } from "../tour/use-tour";

// embedded/onChatCreated: lo usa el panel lateral (chat-dock) para quedarse en el panel en vez de navegar.
function Chat({ embedded = false, onChatCreated = null }) {
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const tour = useTour();
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [previewMessages, setPreviewMessages] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const abortControllerRef = useRef(null);

  const handleSendMessage = async (
    filesData = [],
    retryCount = 0,
    savedMessage = null,
  ) => {
    const MAX_RETRIES = 6;

    // Normalizar filesData. Mismo tratamiento que chat-view.jsx: los adjuntos que
    // vienen como URL (reenviados o reutilizados) tambien cuentan, antes se caian
    // aqui y el mensaje se enviaba sin ellos (o ni se enviaba).
    let actualFiles = [];
    let forwardedAttachments = [];
    if (
      filesData &&
      typeof filesData === "object" &&
      !Array.isArray(filesData)
    ) {
      actualFiles = filesData.files || [];

      if (Array.isArray(filesData.attachments_image_url)) {
        filesData.attachments_image_url.forEach((url) => {
          forwardedAttachments.push({ url, file_type: "image" });
        });
      }

      if (Array.isArray(filesData.attachment_video_url)) {
        filesData.attachment_video_url.forEach((url) => {
          forwardedAttachments.push({ url, file_type: "video" });
        });
      }
    } else if (Array.isArray(filesData)) {
      actualFiles = filesData;
    }

    // Usar savedMessage en reintentos, message en el primer intento
    const userMessage = retryCount > 0 ? savedMessage : message;

    // Solo validar en el primer intento
    if (retryCount === 0) {
      if (
        (!message.trim() &&
          actualFiles.length === 0 &&
          forwardedAttachments.length === 0) ||
        isSending
      ) {
        return;
      }

      setMessage("");

      // Add user message immediately with attachment preview
      const tempUserMsg = {
        id: Date.now(),
        role: "user",
        content:
          userMessage ||
          (actualFiles.length > 0 || forwardedAttachments.length > 0
            ? "[Files attached]"
            : ""),
        attachments: [
          ...actualFiles.map((f) => ({
            url: f.isUrl ? f.url : f.preview,
            file_type: f.type,
          })),
          ...forwardedAttachments,
        ],
      };
      setPreviewMessages([tempUserMsg]);

      setIsSending(true);
      setIsCreating(true);
      setIsTyping(true);

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      abortControllerRef.current = new AbortController();
    }

    try {
      const response = await postMessage(
        userMessage,
        null,
        filesData,
        abortControllerRef.current.signal,
      );

      // Check for backend error even if success is true
      // Backend typo is "resonse", checking both to be safe
      const responseMsg = response.message ? response.message.trim() : "";

      if (
        responseMsg === "error|resonse_empty" ||
        responseMsg === "error|response_empty"
      ) {
        if (retryCount < MAX_RETRIES) {
          // Pequeña pausa antes de reintentar
          await new Promise((resolve) => setTimeout(resolve, 1000));
          return handleSendMessage(filesData, retryCount + 1, userMessage);
        }
        throw new Error("Server error: " + responseMsg);
      }

      if (response.success && response.chat_id) {
        // Revalidate to refresh chat list in sidebar
        await revalidator.revalidate();
        if (onChatCreated) onChatCreated(response.chat_id);
        else navigate(`/app/${response.chat_id}`);
        // Despues de navegar: si no, la guia se cierra al cambiar de pagina.
        setTimeout(() => tour.auto(response.actions), 0);
      }
    } catch (error) {
      if (error.name === "AbortError") {
        setPreviewMessages([]);
        setIsSending(false);
        setIsCreating(false);
        setIsTyping(false);
        abortControllerRef.current = null;
      } else {
        // Si hay error de red y no hemos excedido los reintentos, reintentar
        if (retryCount < MAX_RETRIES) {
          await new Promise((resolve) => setTimeout(resolve, 1000));
          return handleSendMessage(filesData, retryCount + 1, userMessage);
        }
        setMessage(userMessage);
        setPreviewMessages([]);
        setIsSending(false);
        setIsCreating(false);
        setIsTyping(false);
        abortControllerRef.current = null;
      }
      return;
    }

    // Solo limpiar estado si es el intento final exitoso
    setIsSending(false);
    setIsCreating(false);
    setIsTyping(false);
    abortControllerRef.current = null;
  };

  const handleCancel = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsSending(false);
      setIsCreating(false);
      setIsTyping(false);
    }
  };

  return (
    <ChatMain
      selectedChat={null}
      message={message}
      onMessageChange={setMessage}
      onSendMessage={handleSendMessage}
      onCancel={handleCancel}
      isSending={isSending}
      isCreating={isCreating}
      messages={previewMessages}
      isTyping={isTyping}
      embedded={embedded}
    />
  );
}

export default Chat;
