/**
 * Crea el formulario de comentarios del sitio en Google Forms.
 * Uso: abrir https://script.google.com → Nuevo proyecto → pegar este archivo → Ejecutar «crearFormulario».
 * Al terminar, el registro (Ver → Registros) muestra el enlace público para el pie del sitio.
 */
function crearFormulario() {
  const form = FormApp.create("¿Cómo se dice…? · Comentarios");
  form.setDescription("Abierto a cualquier persona. Todas las preguntas son opcionales.")
    .setCollectEmail(false)
    .setLimitOneResponsePerUser(false)
    .setAllowResponseEdits(false)
    .setShowLinkToRespondAgain(true)
    .setConfirmationMessage("¡Gracias! Leemos todos los comentarios.");

  form.addParagraphTextItem()
    .setTitle("¿Falta alguna palabra o sobra alguna?")
    .setHelpText("Según tu experiencia: qué palabra, para qué concepto y en qué país.");

  form.addParagraphTextItem()
    .setTitle("¿Algún otro comentario o pregunta?");

  Logger.log("Enlace público: " + form.getPublishedUrl());
  Logger.log("Editar: " + form.getEditUrl());
}
