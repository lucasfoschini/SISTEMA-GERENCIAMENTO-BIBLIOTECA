const readline = require("readline");

// ─────────────────────────────────────────────
//  Classe Livro
// ─────────────────────────────────────────────
class Livro {
  constructor(id, titulo, autor, ano) {
    this.id = id;
    this.titulo = titulo;
    this.autor = autor;
    this.ano = ano;
    this.disponivel = true;
    this.emprestimoAtual = null; // { usuarioId, dataEmprestimo }
  }

  emprestar(usuarioId) {
    if (!this.disponivel) {
      throw new Error(`O livro "${this.titulo}" já está emprestado.`);
    }
    this.disponivel = false;
    this.emprestimoAtual = {
      usuarioId,
      dataEmprestimo: new Date().toLocaleDateString("pt-BR"),
    };
  }

  devolver() {
    if (this.disponivel) {
      throw new Error(`O livro "${this.titulo}" já está disponível.`);
    }
    this.disponivel = true;
    this.emprestimoAtual = null;
  }

  get status() {
    return this.disponivel ? "✅ Disponível" : "📖 Emprestado";
  }

  toString() {
    return `[${this.id}] "${this.titulo}" — ${this.autor} (${this.ano}) | ${this.status}`;
  }
}

// ─────────────────────────────────────────────
//  Classe Usuario
// ─────────────────────────────────────────────
class Usuario {
  constructor(id, nome, email) {
    this.id = id;
    this.nome = nome;
    this.email = email;
    this.livrosEmprestados = []; // lista de IDs de livros
  }

  adicionarEmprestimo(livroId) {
    this.livrosEmprestados.push(livroId);
  }

  removerEmprestimo(livroId) {
    this.livrosEmprestados = this.livrosEmprestados.filter((id) => id !== livroId);
  }

  toString() {
    const qtd = this.livrosEmprestados.length;
    return `[${this.id}] ${this.nome} <${this.email}> | Livros em mão: ${qtd}`;
  }
}

// ─────────────────────────────────────────────
//  Classe Emprestimo  (registro histórico)
// ─────────────────────────────────────────────
class Emprestimo {
  constructor(livroId, usuarioId) {
    this.livroId = livroId;
    this.usuarioId = usuarioId;
    this.dataEmprestimo = new Date().toLocaleDateString("pt-BR");
    this.dataDevolucao = null;
    this.ativo = true;
  }

  encerrar() {
    this.dataDevolucao = new Date().toLocaleDateString("pt-BR");
    this.ativo = false;
  }
}

// ─────────────────────────────────────────────
//  Classe Biblioteca
// ─────────────────────────────────────────────
class Biblioteca {
  constructor(nome) {
    this.nome = nome;
    this.livros = [];
    this.usuarios = [];
    this.emprestimos = [];
    this._nextLivroId = 1;
    this._nextUsuarioId = 1;
  }

  // ---------- Livros ----------

  cadastrarLivro(titulo, autor, ano) {
    const livro = new Livro(this._nextLivroId++, titulo, autor, ano);
    this.livros.push(livro);
    return livro;
  }

  buscarLivro(id) {
    return this.livros.find((l) => l.id === id) || null;
  }

  listarLivros() {
    return [...this.livros];
  }

  // ---------- Usuários ----------

  cadastrarUsuario(nome, email) {
    if (this.usuarios.find((u) => u.email === email)) {
      throw new Error(`Já existe um usuário com o e-mail "${email}".`);
    }
    const usuario = new Usuario(this._nextUsuarioId++, nome, email);
    this.usuarios.push(usuario);
    return usuario;
  }

  buscarUsuario(id) {
    return this.usuarios.find((u) => u.id === id) || null;
  }

  listarUsuarios() {
    return [...this.usuarios];
  }

  // ---------- Empréstimos ----------

  realizarEmprestimo(livroId, usuarioId) {
    const livro = this.buscarLivro(livroId);
    if (!livro) throw new Error(`Livro com ID ${livroId} não encontrado.`);

    const usuario = this.buscarUsuario(usuarioId);
    if (!usuario) throw new Error(`Usuário com ID ${usuarioId} não encontrado.`);

    livro.emprestar(usuarioId); // lança erro se já estiver emprestado

    usuario.adicionarEmprestimo(livroId);

    const emprestimo = new Emprestimo(livroId, usuarioId);
    this.emprestimos.push(emprestimo);

    return emprestimo;
  }

  realizarDevolucao(livroId) {
    const livro = this.buscarLivro(livroId);
    if (!livro) throw new Error(`Livro com ID ${livroId} não encontrado.`);

    if (livro.disponivel) {
      throw new Error(`O livro "${livro.titulo}" não está emprestado.`);
    }

    const usuarioId = livro.emprestimoAtual.usuarioId;
    const usuario = this.buscarUsuario(usuarioId);
    if (usuario) usuario.removerEmprestimo(livroId);

    // encerra o registro de empréstimo ativo
    const emprestimo = this.emprestimos
      .slice()
      .reverse()
      .find((e) => e.livroId === livroId && e.ativo);
    if (emprestimo) emprestimo.encerrar();

    livro.devolver();

    return { livro, usuario };
  }

  // ---------- Relatórios ----------

  relatorioEmprestadosAtualmente() {
    return this.livros.filter((l) => !l.disponivel);
  }

  relatorioTodosComStatus() {
    return this.livros.map((l) => {
      let extra = "";
      if (!l.disponivel) {
        const u = this.buscarUsuario(l.emprestimoAtual.usuarioId);
        extra = ` → emprestado p/ ${u ? u.nome : "?"} em ${l.emprestimoAtual.dataEmprestimo}`;
      }
      return `  ${l.toString()}${extra}`;
    });
  }
}

// ─────────────────────────────────────────────
//  Menu interativo
// ─────────────────────────────────────────────
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

const perguntar = (prompt) =>
  new Promise((res) => rl.question(prompt, (ans) => res(ans.trim())));

const linha = () => console.log("─".repeat(52));
const titulo = (t) => { linha(); console.log(`  ${t}`); linha(); };

const biblioteca = new Biblioteca("Biblioteca Central");

// Dados de demonstração
(function seedDados() {
  biblioteca.cadastrarLivro("O Senhor dos Anéis", "J.R.R. Tolkien", 1954);
  biblioteca.cadastrarLivro("Dom Quixote", "Miguel de Cervantes", 1605);
  biblioteca.cadastrarLivro("1984", "George Orwell", 1949);
  biblioteca.cadastrarLivro("O Pequeno Príncipe", "Antoine de Saint-Exupéry", 1943);
  biblioteca.cadastrarUsuario("Ana Lima", "ana@email.com");
  biblioteca.cadastrarUsuario("Bruno Souza", "bruno@email.com");
})();

async function menu() {
  while (true) {
    titulo("📚  " + biblioteca.nome);
    console.log("  1. Cadastrar livro");
    console.log("  2. Cadastrar usuário");
    console.log("  3. Realizar empréstimo");
    console.log("  4. Registrar devolução");
    console.log("  5. Ver livros emprestados agora");
    console.log("  6. Relatório completo de livros");
    console.log("  7. Listar usuários");
    console.log("  0. Sair");
    linha();

    const opcao = await perguntar("  Escolha uma opção: ");

    try {
      switch (opcao) {
        // ── 1: Cadastrar livro ──────────────────
        case "1": {
          titulo("➕  Cadastrar Livro");
          const titulo_livro = await perguntar("  Título   : ");
          const autor   = await perguntar("  Autor    : ");
          const ano     = await perguntar("  Ano      : ");
          if (!titulo_livro || !autor || !ano) throw new Error("Preencha todos os campos.");
          const livro = biblioteca.cadastrarLivro(titulo_livro, autor, parseInt(ano));
          console.log(`\n  ✅ Livro cadastrado com ID ${livro.id}.`);
          break;
        }

        // ── 2: Cadastrar usuário ────────────────
        case "2": {
          titulo("👤  Cadastrar Usuário");
          const nome  = await perguntar("  Nome   : ");
          const email = await perguntar("  E-mail : ");
          if (!nome || !email) throw new Error("Preencha todos os campos.");
          const usuario = biblioteca.cadastrarUsuario(nome, email);
          console.log(`\n  ✅ Usuário cadastrado com ID ${usuario.id}.`);
          break;
        }

        // ── 3: Realizar empréstimo ──────────────
        case "3": {
          titulo("📤  Realizar Empréstimo");
          console.log("  Livros disponíveis:");
          biblioteca.listarLivros()
            .filter((l) => l.disponivel)
            .forEach((l) => console.log(`    ${l}`));
          console.log("\n  Usuários cadastrados:");
          biblioteca.listarUsuarios().forEach((u) => console.log(`    ${u}`));
          linha();
          const livroId   = parseInt(await perguntar("  ID do livro   : "));
          const usuarioId = parseInt(await perguntar("  ID do usuário : "));
          biblioteca.realizarEmprestimo(livroId, usuarioId);
          const livro   = biblioteca.buscarLivro(livroId);
          const usuario = biblioteca.buscarUsuario(usuarioId);
          console.log(`\n  ✅ "${livro.titulo}" emprestado para ${usuario.nome}.`);
          break;
        }

        // ── 4: Registrar devolução ──────────────
        case "4": {
          titulo("📥  Registrar Devolução");
          const emprestados = biblioteca.relatorioEmprestadosAtualmente();
          if (emprestados.length === 0) {
            console.log("  Nenhum livro emprestado no momento.");
            break;
          }
          console.log("  Livros emprestados:");
          emprestados.forEach((l) => {
            const u = biblioteca.buscarUsuario(l.emprestimoAtual.usuarioId);
            console.log(`    [${l.id}] "${l.titulo}" — com ${u ? u.nome : "?"}`);
          });
          linha();
          const livroId = parseInt(await perguntar("  ID do livro devolvido: "));
          const { livro, usuario } = biblioteca.realizarDevolucao(livroId);
          console.log(`\n  ✅ "${livro.titulo}" devolvido por ${usuario ? usuario.nome : "usuário"}.`);
          break;
        }

        // ── 5: Livros emprestados agora ─────────
        case "5": {
          titulo("📋  Livros Emprestados Agora");
          const lista = biblioteca.relatorioEmprestadosAtualmente();
          if (lista.length === 0) {
            console.log("  Nenhum livro emprestado no momento.");
          } else {
            lista.forEach((l) => {
              const u = biblioteca.buscarUsuario(l.emprestimoAtual.usuarioId);
              console.log(
                `  [${l.id}] "${l.titulo}" (${l.autor})\n` +
                `        → ${u ? u.nome : "?"} | desde ${l.emprestimoAtual.dataEmprestimo}`
              );
            });
          }
          break;
        }

        // ── 6: Relatório completo ───────────────
        case "6": {
          titulo("📊  Relatório Completo de Livros");
          const linhas = biblioteca.relatorioTodosComStatus();
          if (linhas.length === 0) {
            console.log("  Nenhum livro cadastrado.");
          } else {
            linhas.forEach((l) => console.log(l));
          }
          break;
        }

        // ── 7: Listar usuários ──────────────────
        case "7": {
          titulo("👥  Usuários Cadastrados");
          const usuarios = biblioteca.listarUsuarios();
          if (usuarios.length === 0) {
            console.log("  Nenhum usuário cadastrado.");
          } else {
            usuarios.forEach((u) => console.log(`  ${u}`));
          }
          break;
        }

        // ── 0: Sair ─────────────────────────────
        case "0": {
          titulo("📊  Status Final da Biblioteca");
          biblioteca.relatorioTodosComStatus().forEach((l) => console.log(l));
          linha();
          console.log("  Até logo! 👋\n");
          rl.close();
          return;
        }

        default:
          console.log("  ⚠️  Opção inválida. Tente novamente.");
      }
    } catch (err) {
      console.log(`\n  ❌ Erro: ${err.message}`);
    }

    await perguntar("\n  [Enter para continuar]");
  }
}

menu();
