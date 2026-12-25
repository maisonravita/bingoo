/** Une adresse de page écrite à la main par l'IA est fausse une fois sur deux : seul {{lien}} mène à l'espace du client. */
export const liensVrais = (texte) => String(texte ?? "").replace(/https?:\/\/[^\s]*\/app\/[^\s]*|(?:https?:\/\/)?[^\s]*\?page=[^\s]*/g, "{{lien}}").replace(/(\{\{lien\}\})(?:\s*\{\{\s*(?:jeton|token)\s*\}\})+/g, "$1");
