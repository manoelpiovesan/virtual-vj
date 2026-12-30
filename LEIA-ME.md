# Virtual VJ

Visuais ao vivo para DJ, gerados a partir da webcam e reagindo ao som. Não precisa instalar nada: roda no Chrome ou no Edge que já vêm no Windows. A pasta inteira é portátil (dá para levar num pendrive).

> A interface do app é em inglês. Abaixo, os nomes dos botões aparecem como estão na tela.

## Como usar

1. Conecte o projetor como **tela estendida** (Win + P → *Estender*) e ligue a webcam externa.
2. Dê dois cliques em **`Iniciar Virtual VJ.bat`**. O painel de controle abre no notebook.
3. Clique no botão **▶ (play)** no canto direito da barra de ferramentas, o "Open output". A janela de saída tenta ir sozinha para a segunda tela. Se não for, arraste-a para o projetor.
4. **Clique uma vez na janela do projetor** (ou aperte `F`) para deixá-la em tela cheia.
5. Em *Video & performance*, escolha a webcam externa. Em *Audio*, escolha o microfone ou a entrada de linha (line-in) que capta o som.

## A tela do painel

- **Styles** (à esquerda): a galeria, como a caixa de ferramentas do Paint.
- **Centro**: a prévia do que está no projetor, com as 24 cenas logo abaixo. A prévia se ajusta ao espaço que sobra, então a prévia e as cenas aparecem juntas, sem rolagem. Arraste a **alça** entre a prévia e as cenas para diminuir a prévia: os slots crescem e ocupam o espaço. O tamanho fica lembrado; duplo clique na alça (ou arrastar até embaixo) volta ao automático.
- **Direita**: os ajustes *Visual*, *MIDI*, *Audio*, *Video & performance* e *Image / logo*. Clique no título de uma seção (ou use Enter/Espaço nele) para **recolher ou expandir**; o que você recolheu fica lembrado.
- **Embaixo**: a caixa de cores com as paletas, o controle *Hue* e a barra de status (camera, audio, output, gpu, midi).
- A barra de cima cabe numa linha só e **não troca mais de efeito**: a troca é toda pelas **cenas** (os botões ◀ ▶ ficam ao lado do título *Scenes*, embaixo da prévia). Em janelas mais estreitas ela esconde as teclas dos botões.
- O botão **⚙** abre as **Settings**, onde você escolhe o **estilo do painel**. O padrão é o *Hardware*. São seis estéticas diferentes (não só cores; quem tinha escolhido Glass ou Swiss passa automaticamente para Booth ou Crate): *Hardware* (equipamento de rack, com metal, parafusos, leituras LCD âmbar e faders), *Retro Paint* (neobrutalista, o original), *Studio* (escuro e plano, de app profissional), *Terminal* (console verde, tudo monoespaçado), *Booth* (inspirado no rekordbox: painéis cinza-carvão com barra de título, faders com escala, azul e o laranja de cue) e *Crate* (inspirado no Serato: preto puro, sem bordas, sliders com cursor de playhead, vermelho e ciano). **Todos têm modo escuro e modo claro**: em *Mode* escolha *Dark*, *Light* ou *System* (acompanha o tema do Windows). Por exemplo, o Hardware claro vira um painel de alumínio e o Terminal claro vira tinta verde em papel. A escolha de estilo e de modo fica salva e nunca afeta a imagem do projetor.
- O botão **?** (ao lado do play) mostra os atalhos.
- Ao trocar para a webcam, a tela fica preta até a imagem chegar (o boneco de demonstração só aparece se a câmera não abrir).

## Atalhos (no painel)

| Tecla | Ação |
|---|---|
| `1`–`9`, `0` | Estilos 1 a 10 |
| `Shift` + `1`–`0` | Estilos 11 a 20 |
| `Alt` + `1`–`0` | Estilos 21 a 30 |
| `←` `→` ou ◀ ▶ (ao lado das cenas) | Cena anterior / próxima. Sem nenhuma cena salva, passam pelos estilos |
| `Espaço` | Flash |
| `B` | Blackout |
| `N` | Sem efeito (**No FX**) — mostra o vídeo/webcam cru |
| `R` | **Randomizar**: sorteia um efeito e embaralha o visual dele (igual ao botão do dado na barra de cima) |
| `T` | Tap tempo (BPM) |
| `G` | Grade de perspectiva (o botão **⬚ Keystone** abre a janela de ajuste) |
| `Ctrl+Z` | Desfazer: traz de volta uma cena apagada ou sobrescrita |
| `Ctrl+S` / `Ctrl+O` | Salvar / abrir o projeto (arquivo `.vvj`) |

## Estilos

1 ASCII · 2 Digital Rain · 3 Mosaic · 4 Neon Edges · 5 Thermal · 6 RGB Glitch · 7 Particles · 8 Kaleidoscope · 9 Halftone · 0 Motion Aura
⇧1 Tunnel · ⇧2 Liquid · ⇧3 VHS · ⇧4 Pixel Dither · ⇧5 Pop Art · ⇧6 Infinite Feedback · ⇧7 Slit-scan · ⇧8 Ridgelines
**Terminal:** ⇧9 Terminal CRT · ⇧0 Hex Dump · Alt1 Binary · Alt2 ANSI DOS
**Feedback:** ⇧6 Infinite Feedback · Alt3 Infinite Mirror · Alt4 Infinite Spiral · Alt5 Smoke · Alt6 Datamosh · Alt7 Beat Echo
**Novos (sem atalho, clique ou MIDI):** LED Wall · Video Wall · Tiny Planet · Op Art · Zoom Blur · Cel Shade · Pixel Sort · Starfield · Night Vision · Fisheye · Swirl · Blueprint · Riso Print · Prism · Shatter · Wave Flag · Droste · Quad Mirror · Emboss · Synthwave · Hologram · Spiral Line · Block Glitch

- **Intensity**: o quanto o visual reage às batidas.
- **Detail**: a resolução (de caracteres, pontos, blocos ou linhas).
- **Exposure**, **Contrast** e **Threshold**: clareiam a câmera, dão mais contraste e mandam para o preto tudo o que for mais escuro que o limite. Use quando a imagem estiver apagada. Duplo clique volta ao padrão.
- **Para vídeos de fundo preto** (68 estilos): *CGA DOS*, *Teletext*, *Braille*, *Code Object*, *Echo Trails*, *Fire Aura*, *Electric Arc*, *Aura Rings*, *Laser Scan*, *Clone Burst*, *Light Rays*, *Signal Tear*, *Pixel Dust*, *Edge ASCII*, *Extrude 3D*, *Shockwave*, *Mandala*, *Light Drip*, *Sparks*, *Liquid Chrome*, *Constellation*, *Anaglyph 3D*, *Neon Stripes*, *Pocket LCD*, *ZX Clash*, *DOS Windows*, *Circuit Board*, *Target HUD*, *Barcode*, *Voxels*, *Point Cloud*, *Plasma Fill*, *Nebula Fill*, *Slice Explode*, *Mirror Floor*, *Laser Web*, *Bubbles*, *EQ Fill*, *Blob Tracker*, *Reticle Lock*, *Zoom Inspector*, *Scan Metrics*, *Mesh Lock*, *Brick Handheld*, *Virtual Red*, *VFD Display*, *Plasma Panel*, *Color Handheld*, *Pixel Glow*, *Pixel Neon*, *Pixel Trails*, *Pixel Burst*, *Dot Glow*, *LCD Macro*, *LCD Ghost*, *LCD Segments*, *Virtual Depth* e *Arcade Glow*, *Bayer 2x2*, *Bayer 4x4*, *Bayer 8x8*, *Bayer RGB*, *Bayer Shuffle*, *Noise Dither*, *Cluster Dither*, *Line Dither*, *Dither Glow*, *Dither Trails*. O preto continua preto e o efeito age no objeto e em volta dele. Se o fundo não estiver totalmente preto, suba o **Threshold**; se o objeto sumir, suba o **Exposure**.
- **Paletas** (caixa de cores), **Hue** e **Animated colors**: as cores. Na paleta **CAM**, os estilos usam as cores reais da imagem. São 22 opções: além de Matrix, Neon, Fire, Ice, Rainbow e White, há *Sunset*, *Vaporwave*, *Cyberpunk*, *Teal & Orange*, *Toxic*, *Lava*, *Ocean*, *Blacklight*, *Infrared*, *Pastel*, *Blood*, *Gold*, *Sepia* e *Noir red, Two tone (quase só preto e branco, e suas próprias paletas: o botão **✎** no fim da caixa de cores abre o **Palette editor**, que começa nas cores da paleta escolhida; arraste os marcadores, clique num ponto vazio para somar uma cor (até 8), dê um nome e use **Save palette**; a paleta nova aparece na barra de baixo. A cena guarda as cores, então apagar ou mudar uma paleta não altera cenas já gravadas)*. Passe o mouse sobre a amostra para ver o nome. *White*, *Gold*, *Sepia* e *Noir red* têm cor fixa: o Hue e o Animated colors não mudam essas quatro. Para uma grade exatamente como na amostra, desligue o **Animated colors**.
- **Flash on beat** e **Switch every…**: deixam o show rodar no automático. O **Flash on beat**, como o **Mirror**, é geral: não muda quando você troca de cena.
- **Randomizar** (botão do dado na barra de cima, ou a tecla `R`): sorteia um efeito e embaralha o visual dele: Intensity, Detail, Exposure, Contrast, Threshold, paleta, Hue e Animated colors, sempre em faixas que mantêm a imagem visível. Ele **não mexe no fundo** (webcam, formas, vídeo ou texto, com as configurações de cada um), na imagem/logo, no Mirror, no Flash on beat, no Strobe, no BPM nem nas cenas. Se o **No FX** estiver ligado, ele é desligado para o efeito sorteado aparecer. Nunca repete o efeito anterior, e dá para mapear no MIDI Learn.
- **Cenas** (24 slots abaixo da prévia): uma cena é uma "foto" completa do que está na tela, e **cada cena tem o próprio tipo de fundo**. Clique num slot vazio (**+**) para criar uma cena: abre uma janela para escolher o fundo (*Webcam*, *Abstract shapes*, *File* ou *Text*), com as opções dele funcionando ao vivo, e **Save scene** grava. Clique numa cena salva para chamá-la de volta. Veja *O fundo de cada cena* mais abaixo.
- **Coleções de cenas**: as abas acima dos slots são coleções (pastas), cada uma com a própria página de 24 cenas. Um clique na aba troca os slots; a imagem no ar só muda quando você chamar uma cena. Os botões ficam à direita da linha da transição: **+** cria uma coleção, **⧉** duplica a coleção aberta com todos os slots (cenas, imagens, vídeos e miniaturas; a cópia é independente), **✎** (ou duplo clique na aba) renomeia e **✕** apaga a coleção com as cenas dela. São até 100 (role a roda do mouse sobre as abas para ver todas), cada aba pode ir para um pad no MIDI Learn, e ◀ ▶, a troca automática e o **clear** valem só para a coleção aberta. O que você já tinha vira a coleção *Set 1*.
- **Transição entre cenas**: no seletor **Transition**, na linha logo acima dos slots (cada coleção guarda a sua transição e a duração; uma coleção nova começa com as da atual), escolha *Cut* (corte seco, o padrão), *Fade*, *Dip to black*, *White flash*, *Wipe*, *Wipe up*, *Slide*, *Slide up*, *Zoom*, *Shrink*, *Spin*, *Flip*, *Circle*, *Diamond*, *Doors*, *Clock*, *Blinds*, *Blocks*, *Pixelate*, *Glitch*, *Blur* ou *Random* (sorteia a cada troca). O controle ao lado é a duração (0,15 a 2 s, mapeável no MIDI Learn). Vale para cliques, ◀ ▶, teclado, MIDI e troca automática, na prévia e no projetor; o quadro antigo fica na tela até o fundo da nova cena carregar.
- **Flash em glow**: no botão de opções ao lado do **Flash**, escolha **White** (a tela inteira fica branca, o padrão) ou **Glow** (só as partes claras acendem e ganham um halo; o preto continua preto). Vale para o botão, o *Flash on beat*, o MIDI e o celular. O mesmo menu tem a **intensidade** do glow. No painel Visual, o slider **Glow**, abaixo do **Strobe**, pisca o glow no ritmo da música, do mesmo jeito que o strobo (que continua branco).
- **Cutout person** (recorte de pessoa): ao criar ou editar uma cena de **webcam**, marque a opção para ficar só a pessoa, com o fundo preto. Fica salva na cena. Precisa do `VirtualVJ.exe` (ou do `remote_server.py`) e de uma boa placa de vídeo; não funciona abrindo o `index.html` direto do disco.
- **Chroma key**: em cenas de **vídeo ou imagem**, faz o fundo verde (ou azul) virar preto. Escolha a cor em **Key color** e ajuste a **Tolerance**. Fica salvo na cena.
- **Paleta ou estilo na coleção inteira**: clique com o **botão direito** numa paleta ou num estilo e escolha **Add to all slots in this collection**. Um balão deixa **Save** (manter) ou **Undo** (desfazer), e o **Ctrl+Z** também volta. O **Save** refaz as miniaturas. Cenas de webcam com a câmera desligada são refeitas quando vão ao ar.
- **Decks A e B** (opcional): ligue em **⚙ Settings → Decks → 2 decks**; o padrão é **1 deck**, em que clicar numa cena já a põe no ar. Com 2 decks, embaixo da prévia ficam os decks A e B com um **crossfader** no meio, e a saída é a mistura dos dois. **Arraste** um slot até um deck para carregar a cena nele. **Clicar** num slot (ou usar um pad MIDI, as setas ou o celular) carrega a cena no deck que está mais no ar, com a transição escolhida. Carregar o deck que está fora do ar não aparece na saída, então dá para preparar a próxima cena ali. Diferente da transição, que congela a cena antiga, aqui as duas continuam vivas, e os ajustes, as cores e os efeitos se misturam no caminho. O painel acompanha o deck mais no ar, e o que você mexer fica nele, sem mudar a cena salva. No meio do fader, com estilos ou fundos diferentes, o app desenha as duas cenas e exige mais da placa de vídeo. O crossfader também pode ir para um fader MIDI. Ao voltar para 1 deck, continua no ar a cena do deck que estava mais no ar.
  - **O que entra na cena**: o tipo de fundo com as configurações dele (formas, texto ou o arquivo de vídeo/imagem), o estilo, Intensity, Detail, Exposure, Contrast e Threshold, paleta, Hue, Animated colors, o botão No FX e a imagem/logo (a imagem em si, tamanho, posição, opacidade e modo).
  - **O que não entra**: câmera/microfone/BPM, resolução, calibração do projetor (Keystone), Blackout e o Strobe manual.
  - Cada cena pode ter um **nome** (campo *Name* na janela da cena; para renomear, use o **lápis**). A miniatura mostra só o nome; sem nome, mostra o nome do efeito.
  - Ao passar o mouse numa cena aparecem três botões na base dela: o **lápis** edita o fundo (a mesma janela de criação), o **disquete** sobrescreve a cena com o que está na tela agora e a **lixeira** apaga (os dois pedem confirmação). Arrastar uma cena sobre outra troca as duas de lugar. **clear** apaga todas.
  - **Cores**: marque as cenas com uma cor para achar rápido (por exemplo, por clima). Escolha na janela da cena ou clique com o **botão direito** no slot para passar pelas cores. A cor aparece também no controle do celular.
  - **Desfazer**: `Ctrl+Z` ou o botão **↶ undo** (ao lado do **+**) traz de volta cenas apagadas ou sobrescritas, o **clear** e coleções apagadas, com os arquivos. Se o slot já foi ocupado, a cena volta no primeiro vazio. O app lembra as últimas 20 ações **até ser fechado**; o que está no ar não muda.
  - As setas ◀ ▶ e o **Switch every** passam a percorrer só as cenas salvas, na ordem dos slots. Sem nenhuma cena salva, eles voltam a trocar de estilo.
  - Cada slot é mapeável no MIDI Learn: um pad chama a cena. Num slot vazio o pad não faz nada.
  - O arquivo de cada cena fica guardado junto com ela. Quem usava os antigos **6 slots de vídeo** não perde nada: cada cena que usava um deles ganha o próprio arquivo automaticamente (os pads mapeados nesses slots precisam ser mapeados de novo, agora nas cenas).
- **Strobe** (slider, ótimo num knob MIDI): em 0 não pisca. Girando, pisca cada vez mais rápido. Com **Strobe synced to BPM** marcado, ele segue a música em passos de 1 compasso → 2 tempos → 1 tempo → 1/8 → 1/16 → 1/32 (*1 BAR … 1/32*), travado nas batidas. É perfeito para ir subindo durante um build-up e zerar no drop. Desmarcado, vai de 1,5 a 15 piscadas por segundo, sem seguir a música.
- **Opacity** (barra de ferramentas, ótimo num fader MIDI): opacidade da saída inteira (efeitos, vídeo, texto e logo). Em 0 a tela fica preta. Não entra nas cenas, volta a 100% ao reabrir o app e um duplo clique no controle também volta a 100%.
  - No modo *BPM only*, ele usa o BPM do campo (use o TAP). No modo microfone, ele estima o BPM sozinho pelas batidas detectadas.
- **BPM only (no audio)**: se não houver microfone, as batidas seguem o BPM (use o TAP).

## Shaders do Shadertoy

Dá para colar um shader do [shadertoy.com](https://www.shadertoy.com) direto no app.

1. No Shadertoy, copie o código inteiro da aba **Image**.
2. No app, clique em **+ Add shader**, cole o código, dê um nome e clique em **Add pasted code**.
3. O shader entra no fim da lista de *Styles*, com o selo **ST**. Os controles aparecem em **Shader**, à direita.

- **Speed** muda o tempo do shader; em **Colors** dá para trocar as cores originais pela paleta do app.
- Se o código usa `iChannel0` a `iChannel3`, escolha o que entra em cada um: o fundo da cena (câmera, vídeo, formas), ruído ou áudio. Em shader de música, escolha **Audio** no canal que reage ao som.
- Se ele usa `iMouse`, a posição vira o controle **Mouse**.
- Se o shader tem a aba **Common**, cole primeiro o código dela e, logo abaixo, o da aba **Image**, na mesma caixa.
- Não funcionam: shaders com as abas **Buffer A–D**, som gerado pelo shader, cubemaps e texturas específicas do site (use ruído ou o fundo no lugar).
- Shader pesado pode derrubar o FPS: teste antes da festa.
- Cada shader do Shadertoy tem a licença do autor. Sem licença escrita no código, o padrão do site é CC BY-NC-SA 3.0: não comercial e com crédito.

## Shaders ISF

O Virtual VJ roda shaders **ISF** (Interactive Shader Format): um arquivo de shader com um pequeno cabeçalho JSON. Há milhares de graça em [isf.video](https://isf.video). O shader que você adiciona aparece no fim da lista de *Styles*, vai para o projetor e fica salvo no projeto.

1. Clique em **+ Add shader**, acima da lista de estilos.
2. Escolha um ou mais arquivos `.fs`, ou um `.zip` com vários shaders (todos os shaders de dentro são adicionados, o resto do pacote é ignorado), ou cole o código. Também dá para soltar tudo na janela.
3. Clique no card novo. Os controles do shader aparecem à direita, em **Shader**.

- O shader tem os controles dele: *Intensity*, *Detail* e a paleta não mudam o resultado.
- Os 8 primeiros sliders do shader podem ir para um knob MIDI (no MIDI Learn eles aparecem como "Shader: …").
- A **cena** guarda o shader e os ajustes dele. Botões (*event*) valem por um quadro.
- Uma entrada `image` recebe o fundo da cena (câmera, vídeo, formas ou texto). `audio` e `audioFFT` recebem o som do microfone; sem microfone, uma versão feita a partir do BPM.
- Funcionam shaders de vários passes (`TARGET`, `PERSISTENT`, `FLOAT`, e fórmulas de `WIDTH`/`HEIGHT` como `$WIDTH/4.0`).
- Não funcionam: vertex shaders próprios (`.vs`) e imagens em `IMPORTED` (aparecem pretas, com um aviso).
- Se o shader não compilar, o app mostra o erro com o número da linha do seu arquivo. Um erro comum é escrever `1` onde deveria ser `1.0`: a GPU não converte inteiro em decimal sozinha.

Na pasta [`examples/isf`](examples/isf) há sete shaders pequenos para importar e estudar.

## Controlador MIDI

Dá para controlar o Virtual VJ com qualquer controlador MIDI USB (pads, knobs, faders), sem instalar nada.

1. Ligue o controlador **antes** de abrir o Virtual VJ (ou clique em **↻ Rescan** no painel MIDI). Na primeira vez, o navegador pede permissão para usar MIDI: clique em **Permitir**.
2. Clique em **MIDI Learn** (na barra de ferramentas). Os controles que podem ser mapeados ganham um contorno amarelo.
3. Clique no controle da tela (ele fica rosa) e então aperte o pad ou gire o knob do controlador. Pronto, está ligado (contorno verde).
4. Repita para outros controles e aperte `Esc` ou clique de novo em **MIDI Learn** para sair.

O que dá para mapear:
- **Knobs e faders**: Intensity, Detail, Exposure, Contrast, Threshold, Strobe, Hue, Sensitivity, Opacity (da saída) e, da imagem, Size, Position X/Y e Opacity.
- **Pads e botões**: cada um dos 149 estilos, as 24 cenas, ◀ e ▶ ao lado das cenas (cena anterior / próxima — ótimo em dois pads), cada paleta, Flash, Blackout, **No FX** (sem efeito), **Randomizar** (o dado), Grid, TAP, Flash on beat, Mirror, Switch every, Animated colors, Panel preview e Show (imagem).

Os mapeamentos ficam salvos e aparecem no painel **MIDI**, com ✕ para remover (**Clear mappings** apaga todos). O monitor mostra o último sinal recebido, o que ajuda a descobrir se o controlador está mandando algo.

**Luzes dos pads**: se o controlador tiver LEDs, o app acende o pad da cena que está tocando, e também o da coleção aberta, do estilo, do Blackout e das outras chaves ligadas. No painel **MIDI**, **Light up the pads** liga e desliga isso, e **Pad color** muda a cor (ou o brilho, conforme o aparelho). Alguns controladores só aceitam luz vinda do computador num modo próprio: veja o manual dele.

> **Atenção com o rekordbox:** no Windows, normalmente só um programa por vez consegue usar o mesmo aparelho MIDI. Se for a mesma controladora do rekordbox (uma DDJ, por exemplo), o Virtual VJ provavelmente vai mostrar **"midi: in use by another app"**. O mais garantido é usar um controlador MIDI pequeno separado só para os visuais (ex.: Akai LPD8, Korg nanoKONTROL).

## Projetor torto (perspectiva)

Se o projetor não estiver reto com a parede, a imagem sai em forma de trapézio. Para corrigir:

1. Clique no botão **Keystone** na barra de ferramentas. Abre uma janela com três abas, **Corners**, **Mask** e **Areas**, e a grade aparece no projetor.
2. Na aba **Corners**, arraste as 4 bolinhas dos cantos, na janela ou direto na tela do projetor com o mouse, até a grade ficar retangular na parede.
3. Para o ajuste fino, clique num canto e use as **setas** (com `Shift`, o passo é maior).
4. Clique em **Done**: a grade some e o ajuste fica salvo. **Reset corners** volta ao normal.

### Máscara da projeção

Na aba **Mask** você mostra só uma região da projeção e o **resto fica preto**, útil para projetar numa tela, numa porta, num objeto ou num recorte da parede sem vazar luz em volta.

- Escolha a forma: **Rectangle**, **Square** (sempre quadrado, em pixels) ou **Circle** (sempre redondo). **Off** desliga a máscara.
- Na miniatura, **arraste a forma** para mover e a **alça quadrada** para redimensionar (em torno do centro). A parte de fora aparece escura, como vai ficar na projeção. Os sliders **Position X/Y**, **Width/Height** (ou **Size** no quadrado, **Radius** no círculo) fazem o ajuste fino.
- Tudo vai ao vivo para o projetor, e a prévia do painel também mostra o recorte. A grade de calibração continua aparecendo inteira, para você conseguir alinhar.
- A máscara é calibração do equipamento, como os cantos: fica salva, mas **não entra nas cenas**. **Reset mask** volta ao padrão.

Na aba **Areas** você projeta em **vários objetos com um projetor só**:

- **+ Add area** cria uma área (até 8). Arraste a área para mover e os cantos para encaixar no objeto; as setas fazem o ajuste fino (Shift = passo maior). **Round** deixa a área redonda.
- Cada área mostra uma **cena salva**, segue a **cena ao vivo** (*Follow live*), segue **outra área** (*Follow area 1*…), ou mostra um **pedaço da cena ao vivo** (uma imagem só, atravessando as áreas).
- **Trocar a cena de uma área na tela principal:** arraste a cena para cima da área na prévia. Ou clique na área (na prévia ou em **Scenes go to**) e depois nas cenas que quiser; **Live** ou `Esc` volta ao normal. Com uma área escolhida, o menu ao lado diz se ela tem **cena própria** ou **segue** o ao vivo ou outra área: quem segue troca junto. Os botões de **Scenes go to** aceitam MIDI Learn, e com uma área escolhida os pads das cenas também vão para ela.
- Os contornos numerados aparecem no projetor enquanto a aba está aberta. Fora das áreas fica preto, inclusive no flash e no strobo.
- Com as áreas ligadas, a máscara não é usada e as transições viram um fade, só nas áreas ao vivo. O logo de uma cena salva não aparece dentro da área dela.
- Cada cena salva em uso pesa mais na placa de vídeo. Confira o *output: fps* na barra de baixo.

## O fundo de cada cena

O fundo não é mais uma opção do menu lateral: **cada cena tem o próprio**. Ao clicar num slot vazio (ou no **lápis** de uma cena salva), a janela da cena mostra os quatro tipos:

- **Webcam**: a câmera ao vivo (a câmera usada é a escolhida em *Video & performance*).
- **Abstract shapes**: formas geométricas desenhadas só com as arestas.
- **File**: um **vídeo** (roda em loop) ou uma **imagem** (preenche o quadro) do seu computador. Clique em *Choose file…*. O **Save scene** só fica ativo depois que o arquivo é escolhido. Dica: **soltar um vídeo na janela** já cria uma cena nova com ele, no primeiro slot livre (uma imagem solta continua sendo o logo).
- **Text**: texto animado.

O que você mexe na janela aparece ao vivo no projetor. **Save scene** grava a cena, com o estilo e os ajustes que estão na tela naquele momento. **Cancel** (ou fechar a janela) desfaz tudo o que foi mexido.

Qualquer estilo é aplicado sobre o fundo escolhido, e o botão **No FX** mostra o fundo limpo.

### Abstract shapes

Em vez da câmera, entram formas geométricas desenhadas só com as arestas (quadrados, losangos, triângulos, hexágonos, círculos, estrelas ou wireframes 3D), e qualquer estilo é aplicado sobre elas.

- **Shapes**: o tipo de forma (*Mix* mistura todas).
- **Count**, **Speed** e **Line**: quantidade, velocidade e espessura da linha (mapeáveis em knobs MIDI).
- Metade das formas forma um túnel de contornos saindo do centro, e o resto flutua pela tela. Tudo cresce na batida e acelera com o grave.

### Texto

Escolha **Text**, digite o texto (nome do DJ, da festa, uma palavra para o drop…) e escolha o **Motion**. Qualquer estilo é aplicado sobre o texto, e o botão **No FX** mostra o texto limpo.

- **Motions** (todos reagem à batida): *Pulse* (pulsa), *Slam* (entra gigante a cada batida), *Word flash* (uma palavra por batida), *Wave* (letras em onda), *Bounce* (letras pulam), *Scatter* (letras explodem e voltam), *Orbit* (texto em anel girando), *Tunnel* (cópias contornadas saindo do centro), *Flip* (giro), *Marquee* (letreiro rolando), *Typo wall* (parede de linhas alternando direção) e *Glitch* (divisão RGB e fatias deslocadas).
  - Na linha do glitch e da parede: *Slit shift* (faixas horizontais deslizando em sentidos opostos), *Cut* (corte ao meio, as metades fogem na batida), *Grid flash* (grade de textos, células sorteadas acendem invertidas), *Diagonal wall* (parede inclinada), *VHS* (fita gasta, com tracking e linhas de varredura), *Echo* (rastro de cópias contornadas) e *Poster* (cartaz com linhas de tamanhos diferentes).
  - Em 3D: *3D Extrude* (bloco extrudado com a profundidade girando), *3D Carousel* (letras num cilindro girando), *3D Runway* (linhas de texto vindo do horizonte num chão em perspectiva) e *3D Spin* (texto girando em perspectiva).
- **Auto** passa por todos os 23, trocando a cada 8 batidas, ótimo para deixar rodando.
- **Font**, **Size**, **Speed**, **Outline** (só contorno) e **Color**. Size, Speed e Outline são mapeáveis no MIDI Learn. No *Glitch* a cor é fixa (RGB).
- **Sua própria fonte**: clique em **Load font…** e escolha um arquivo `.ttf`, `.otf`, `.woff` ou `.woff2`. Ela entra na lista **Font** (em *Your fonts*), fica guardada no app para as próximas vezes, vai junto para a janela do projetor e é lembrada por cada cena que a usa. Com a fonte escolhida, **Remove font** a apaga; as cenas que a usavam passam a usar Impact.
- Com **Mirror** ligado, o texto também aparece invertido. A webcam é desligada enquanto isso.

### Arquivo (vídeo ou imagem)

O vídeo roda em **loop** e passa pelos efeitos no lugar da câmera; a imagem é ampliada para preencher o quadro. O arquivo fica **guardado junto com a cena** (você pode apagar o original), e a janela do projetor recebe o fundo da cena ativa. Para trocar de clipe ao vivo, basta chamar outra cena (e cada cena é mapeável no MIDI Learn, então um pad troca de clipe).

**Tamanho e posição** (no painel *File* da cena; para mudar depois, o **lápis** da cena): **Size** vai de 10% a 200% e **Position X/Y** move o vídeo ou a imagem; o que ficar fora do quadro dele fica preto (os efeitos passam por cima do conjunto). A 100% o arquivo cobre o quadro, e o **Position** percorre as partes que ficaram de fora (num vídeo vertical, o topo e a base). Diminuindo o **Size** você vê mais dele: um vídeo vertical 9:16 aparece inteiro em 32%. Duplo clique num controle volta ao padrão. Cada cena guarda os seus, e os três podem ir para knobs no MIDI Learn. O **Mirror** da barra também espelha o vídeo e a imagem; ele não faz parte da cena e vale para todas.

**Velocidade do vídeo:** com uma cena de vídeo no ar, o painel **Visual** mostra **Video speed**, de 0,25× a 2× (duplo clique volta a 1×). Cada cena guarda a sua: ajuste e grave por cima da cena (ícone de disquete). Aceita MIDI Learn e a automação serra/seno. Abaixo de 1× o vídeo fica menos fluido, porque mostra menos quadros por segundo.

## Imagem / logo por cima

No painel **Image / logo**, clique em **Load…** e escolha um PNG, JPG, GIF ou WebP. A imagem fica salva para as próximas vezes. O **Mirror** da barra também espelha o logo (a posição dele não muda); se o logo tiver letras, desligue o Mirror para lê-las normalmente.

- **On top of effects**: a imagem aparece nítida sobre o visual. Com **Pulse on beat**, ela cresce um pouco em cada batida.
- **Into the camera (gets the effect)**: a imagem é misturada à câmera *antes* do efeito, então o logo também vira ASCII, glitch, feedback…
- **Blend**: *Normal*, *Screen* (o preto da imagem some, ótimo para logos em fundo preto) ou *Difference*.
- **Animation**: faz o logo se mexer, nos dois modos: *Spin 360° (continuous)* (gira sem parar), *Spin 360° on each beat* (uma volta completa a cada batida), *Pump* (cresce e volta na batida), *Breathe* (respira devagar), *Bounce* (pula na batida), *Shake* (treme na batida), *Blink* (pisca na batida), *Wobble* (balança de um lado a outro), *Float* (flutua), *Orbit* (anda em círculo) e *Flip* (vira como uma moeda). **Anim speed** muda a velocidade. A animação entra na cena junto com o logo.
- **Size**, **Position X/Y**, **Opacity** e **Anim speed** podem ir para knobs do MIDI, e **Show** pode ir para um pad.

Um PNG com fundo transparente dá o melhor resultado.

## Salvar e abrir um projeto

Em **⚙ Settings → Project**:

- **Save project…** (ou `Ctrl+S`) grava um arquivo `.vvj` com tudo: as 24 cenas com as miniaturas, os ajustes, o mapeamento do MIDI e todos os arquivos guardados (vídeos e imagens das cenas, logo e fontes). Bom para fazer backup, levar o set para outro computador ou ter um projeto por festa.
- **Open project…** (ou `Ctrl+O`, ou arrastar o `.vvj` para a janela) troca o projeto atual pelo do arquivo e recarrega o app. Antes ele pede confirmação, porque substitui as cenas, os ajustes, o MIDI, o logo e as fontes de agora; salve o atual primeiro se quiser guardá-lo.

O estilo e o modo da interface não vão no projeto (são preferência da tela). Com vídeos nas cenas, o arquivo fica do tamanho deles somados. Se a janela do projetor estiver aberta, clique no **▶** de novo depois de abrir um projeto.

## Aplicativo para Windows (VirtualVJ.exe)

Na página de [Releases](https://github.com/manoelpiovesan/virtual-vj/releases/latest) há o **`VirtualVJ.exe`**: um arquivo só, sem instalar nada. Dê dois cliques e o app abre numa janela do Edge ou do Chrome (o Edge já vem no Windows 10 e 11). Fechar a janela encerra o programa.

- **Aviso azul do Windows** ("O Windows protegeu o computador"): o arquivo não é assinado. Clique em **Mais informações** e depois em **Executar assim mesmo**.
- **Firewall:** na primeira vez o Windows pergunta se o app pode usar a rede. Permita nas **redes privadas**; o controle remoto pelo celular precisa disso.
- **Seus dados** (cenas, ajustes, MIDI, logo, fontes) ficam em `%LOCALAPPDATA%\Virtual VJ`. Para guardá-los numa pasta `perfil` ao lado do arquivo (bom para levar o set no pendrive), abra com o parâmetro `--portable` (por exemplo, num atalho: `VirtualVJ.exe --portable`).
- Se a porta 8765 já estiver em uso, ele avisa. Dá para trocar com `--port 8800`, mas as cenas salvas pertencem à porta, então mantenha sempre a mesma.
- O `Iniciar Virtual VJ.bat` continua funcionando para quem usa a pasta do código-fonte, mas só o `.exe` tem o controle remoto.

## Controle remoto pelo celular

<p align="center"><img src="docs/remote.png" alt="O controle no celular: botões principais, coleções e cenas" width="300"></p>

Dá para trocar de cena e mexer nos faders pelo celular, pelo Wi-Fi. Isso funciona no **aplicativo para Windows (`VirtualVJ.exe`)**, que já traz o servidor embutido. No macOS ou no Linux, use o **`remote_server.py`** (Python 3, sem instalar nada extra). A demonstração online e o `Iniciar Virtual VJ.bat` não têm o controle remoto, e a opção **Phone remote** nem aparece neles: uma página na internet não alcança o celular na sua rede, então o app precisa de um pequeno servidor no seu computador.

1. Ligue o computador e o celular na **mesma rede Wi-Fi**.
2. Abra o `VirtualVJ.exe`. (No macOS ou Linux: na pasta do app, rode `python3 remote_server.py` e abra `http://localhost:8765/` no Chrome.)
3. Abra os **Settings** (⚙), clique em **Connect a phone…** e aponte a câmera do celular para o QR code. Se não ler, digite no celular o endereço que aparece embaixo do código. Com um celular conectado, aparece um ícone verde de controle perto do ⚙.

No celular você escolhe **cenas** e **coleções**, aperta **Flash**, **Blackout**, **No FX**, **Random**, **Prev**, **Next** e **TAP**, e mexe nos faders de *Intensity*, *Detail*, *Strobe*, *Opacity*, *Hue*, *Exposure* e, com 2 decks, o crossfader. O celular não salva, não abre e não apaga nada.

- **Segurança:** quem estiver na mesma rede e tiver o link controla seus visuais. O link leva um código secreto que muda toda vez que o app é aberto. Em eventos, use o hotspot do próprio celular ou uma rede privada.
- **Se o celular não conectar:** algumas redes (de balada, hotel, empresa) impedem os aparelhos de se enxergarem. Ligue o hotspot do celular e conecte o computador nele. Se a página nem abrir, libere o app no firewall do computador.
- No `remote_server.py`, a janela do terminal precisa ficar aberta durante o show (Ctrl+C para parar).

## Desempenho (para rodar junto com o rekordbox)

Todos os efeitos rodam na **placa de vídeo** (WebGL2). O processador fica livre para o rekordbox, e o custo de CPU dos visuais é de cerca de 0,1 ms por quadro.

- O indicador **gpu** na barra de status mostra qual placa está sendo usada. Ele deve mostrar **NVIDIA**. Se mostrar *Intel*, vá em **Configurações do Windows → Sistema → Tela → Elementos gráficos**, adicione o Chrome (ou Edge) e escolha **Alto desempenho**.
- **FPS limit = 30** deixa ainda mais folga para o rekordbox, e para projeção costuma ser suficiente.
- Desmarque **Panel preview** durante o show, para a GPU desenhar uma imagem só. A prévia some e os slots de cenas passam a ocupar o centro, com miniaturas grandes.
- A câmera só é enviada à placa de vídeo quando chega um quadro novo.

## Dicas

- Se ficar lento, troque **Resolution** para *Medium* ou *Light*.
- Sem câmera, o app usa uma animação de demonstração (útil para testar).
- As configurações ficam salvas. O perfil do navegador fica na pasta `perfil` e pode ser apagado à vontade.

## Licença

O Virtual VJ tem o código disponível sob a [PolyForm Noncommercial License 1.0.0](LICENSE), com uma permissão extra para apresentações.

- **Pode** usar, estudar, modificar e compartilhar para fins não comerciais.
- **Pode** usar para fazer o visual de apresentações e eventos, **inclusive pagos**.
- **Não pode** vender, alugar ou cobrar pelo software, modificado ou não.
- Outros usos comerciais precisam da autorização do autor.

Este resumo não substitui o [texto da licença](LICENSE), que é em inglês.

Copyright (c) 2026 Manoel Rodrigues. Os arquivos da pasta `mediapipe/` são do Google, sob a Apache License 2.0.
