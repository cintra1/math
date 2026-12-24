// Projeto Firebase do Fibo. A "apiKey" do app web é pública por desenho (quem protege os dados são as
// regras de firebase/firestore.rules), por isso pode ficar no código. Vazio = tudo só neste aparelho.
export const CLOUD = Object.freeze({
  apiKey: '',    // Configurações do projeto > Seus apps > App da Web
  projectId: '', // ex.: fibo-12345
});
