import { nextFrame } from './scene'
import { common, post } from './shaders/common'

/** Texture to draw into */
export interface Target {
  texture: WebGLTexture
  framebuffer: WebGLFramebuffer
  width: number
  height: number
  generateMipmaps(): void
  dispose(): void
}

/** Pile of pictures of the same size */
export interface ImageStack {
  texture: WebGLTexture
  /** Fills one picture. Call finish() once all pictures at hand are in. */
  put(index: number, source: TexImageSource): void
  finish(): void
}

/** Fragment shader, and vertex shader if it has one of its own */
export type ShaderSource = readonly [fragment: string, vertex?: string]

export type Uniform =
  number | readonly number[] | Float32Array | WebGLTexture | Target | ImageStack

export interface Program {
  use(): Program
  /** Sets values by the type the shader declares. Names it does not use are skipped. */
  set(values: Record<string, Uniform>): Program
  /** Draws one triangle that covers everything */
  draw(): Program
}

export interface PostOptions {
  glow?: number
  grain?: number
  time?: number
  exposure?: number
  /** Height from which the picture fades into the page, 1 for never */
  bottom?: number
  /** Strength of the fade at the top */
  top?: number
  /** 0 with the lights off, 1 with the lights on */
  day?: number
  /** Colour of the page to fade into */
  page?: readonly number[]
}

export type Gfx = ReturnType<typeof createGfx>

const head = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray;
${common}`

const fullScreen = `#version 300 es
void main(){
  vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2);
  gl_Position = vec4(p*2.-1., 0., 1.);
}`

/** Thin layer over WebGL2 that all scenes share. Throws if the browser cannot do it. */
export function createGfx(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    powerPreference: 'high-performance'
  })
  if (
    !context ||
    !(
      context.getExtension('EXT_color_buffer_float') ||
      context.getExtension('EXT_color_buffer_half_float')
    )
  ) {
    throw new Error('WebGL2 with float targets is not available')
  }
  const gl = context
  gl.getExtension('OES_texture_float_linear')
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  const noVertices = gl.createVertexArray()
  const parallel = gl.getExtension('KHR_parallel_shader_compile') as {
    COMPLETION_STATUS_KHR: GLenum
  } | null
  const anisotropic = gl.getExtension('EXT_texture_filter_anisotropic')

  function compile(type: GLenum, source: string) {
    const shader = gl.createShader(type)
    if (!shader) throw new Error('The WebGL context is lost')
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    return shader
  }

  const programs = new Map<string, Program>()
  /** Compiles a shader once, however many scenes use it */
  function createProgram(fragment: string, vertex = ''): Program {
    const key = vertex + fragment
    const program = programs.get(key) ?? finish(begin(fragment, vertex))
    programs.set(key, program)
    return program
  }

  interface Pending {
    program: WebGLProgram
    shaders: WebGLShader[]
  }
  const pending = new Map<string, Pending>()
  /** Hands a program to the driver without waiting for it */
  function begin(fragment: string, vertex: string): Pending {
    const key = vertex + fragment
    const started = pending.get(key)
    if (started) return started
    const program = gl.createProgram()
    const shaders = [
      compile(gl.VERTEX_SHADER, vertex ? head + vertex : fullScreen),
      compile(gl.FRAGMENT_SHADER, `${head}out vec4 o;\n${fragment}`)
    ]
    shaders.forEach((shader) => gl.attachShader(program, shader))
    gl.linkProgram(program)
    const entry = { program, shaders }
    pending.set(key, entry)
    return entry
  }

  /**
   * Compiles all shaders side by side while the page stays responsive. Asking for
   * the result of a single one would block until it is done.
   */
  async function warmUp(sources: ShaderSource[], onDone: () => void) {
    const open = new Set(
      [[post] as const, ...sources].map(([fragment, vertex = '']) =>
        begin(fragment, vertex)
      )
    )
    while (open.size) {
      await nextFrame()
      for (const entry of open) {
        const done =
          !parallel ||
          gl.isContextLost() ||
          gl.getProgramParameter(entry.program, parallel.COMPLETION_STATUS_KHR)
        if (!done) continue
        open.delete(entry)
        onDone()
      }
    }
  }

  function finish({ program, shaders }: Pending): Program {
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const logs = shaders.map((shader) => gl.getShaderInfoLog(shader))
      throw new Error(
        [...logs, gl.getProgramInfoLog(program)].filter(Boolean).join('\n') ||
          'The shader does not compile'
      )
    }

    const uniforms = new Map<
      string,
      { at: WebGLUniformLocation | null; type: GLenum; size: number }
    >()
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) as number
    for (let i = 0; i < count; i++) {
      const info = gl.getActiveUniform(program, i)
      if (!info) continue
      uniforms.set(info.name.replace('[0]', ''), {
        at: gl.getUniformLocation(program, info.name),
        type: info.type,
        size: info.size
      })
    }

    let unit = 0
    const self: Program = {
      use() {
        gl.useProgram(program)
        unit = 0
        return self
      },
      set(values) {
        for (const [name, value] of Object.entries(values)) {
          const uniform = uniforms.get(name)
          if (!uniform) continue
          const { at, type, size } = uniform
          const list = value as Float32List
          const single = value as number
          switch (type) {
            case gl.SAMPLER_2D:
            case gl.SAMPLER_2D_ARRAY: {
              const texture =
                'texture' in (value as object)
                  ? (value as Target).texture
                  : (value as WebGLTexture)
              gl.activeTexture(gl.TEXTURE0 + unit)
              gl.bindTexture(
                type === gl.SAMPLER_2D ? gl.TEXTURE_2D : gl.TEXTURE_2D_ARRAY,
                texture
              )
              gl.uniform1i(at, unit++)
              break
            }
            case gl.FLOAT:
              if (size > 1) gl.uniform1fv(at, list)
              else gl.uniform1f(at, single)
              break
            case gl.FLOAT_VEC2:
              gl.uniform2fv(at, list)
              break
            case gl.FLOAT_VEC3:
              gl.uniform3fv(at, list)
              break
            case gl.FLOAT_VEC4:
              gl.uniform4fv(at, list)
              break
            case gl.INT:
              gl.uniform1i(at, single)
              break
          }
        }
        return self
      },
      draw() {
        gl.bindVertexArray(noVertices)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
        return self
      }
    }
    return self
  }

  function filtering(min: GLint, wrap: GLint, type: GLenum = gl.TEXTURE_2D) {
    gl.texParameteri(type, gl.TEXTURE_MIN_FILTER, min)
    gl.texParameteri(type, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(type, gl.TEXTURE_WRAP_S, wrap)
    gl.texParameteri(type, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  }

  /** Keeps a texture sharp on surfaces that are seen at an angle */
  function sharpenAtAngles(type: GLenum) {
    if (!anisotropic) return
    const most = gl.getParameter(
      anisotropic.MAX_TEXTURE_MAX_ANISOTROPY_EXT
    ) as number
    gl.texParameterf(
      type,
      anisotropic.TEXTURE_MAX_ANISOTROPY_EXT,
      Math.min(8, most)
    )
  }

  /** Texture of a single colour, until a picture arrives */
  function createTexture(color: readonly number[] = [0, 0, 0, 0]) {
    const texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array(color)
    )
    filtering(gl.LINEAR, gl.CLAMP_TO_EDGE)
    return texture
  }

  /** "mono" keeps one channel only, for letters. That takes a quarter of the memory. */
  function upload(
    texture: WebGLTexture,
    source: TexImageSource,
    { mono = false } = {}
  ) {
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      mono ? gl.R8 : gl.RGBA,
      mono ? gl.RED : gl.RGBA,
      gl.UNSIGNED_BYTE,
      source
    )
    gl.generateMipmap(gl.TEXTURE_2D)
    filtering(gl.LINEAR_MIPMAP_LINEAR, gl.CLAMP_TO_EDGE)
    sharpenAtAngles(gl.TEXTURE_2D)
  }

  function createStack(
    width: number,
    height: number,
    count: number
  ): ImageStack {
    const type = gl.TEXTURE_2D_ARRAY
    const texture = gl.createTexture()
    const levels = Math.floor(Math.log2(Math.max(width, height))) + 1
    gl.bindTexture(type, texture)
    gl.texStorage3D(type, levels, gl.RGBA8, width, height, count)
    filtering(gl.LINEAR_MIPMAP_LINEAR, gl.CLAMP_TO_EDGE, type)
    sharpenAtAngles(type)
    return {
      texture,
      put(index, source) {
        gl.bindTexture(type, texture)
        gl.texSubImage3D(
          type,
          0,
          0,
          0,
          index,
          width,
          height,
          1,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          source
        )
      },
      finish() {
        gl.bindTexture(type, texture)
        gl.generateMipmap(type)
      }
    }
  }

  function createTarget(
    width: number,
    height: number,
    { float = false, mipmaps = false } = {}
  ): Target {
    const texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      float ? gl.RGBA16F : gl.RGBA8,
      width,
      height,
      0,
      gl.RGBA,
      float ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
      null
    )
    filtering(mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, gl.CLAMP_TO_EDGE)
    const framebuffer = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      texture,
      0
    )
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    return {
      texture,
      framebuffer,
      width,
      height,
      generateMipmaps() {
        gl.bindTexture(gl.TEXTURE_2D, texture)
        gl.generateMipmap(gl.TEXTURE_2D)
      },
      dispose() {
        gl.deleteTexture(texture)
        gl.deleteFramebuffer(framebuffer)
      }
    }
  }

  /** Everything drawn from now on goes to this target, or to the canvas */
  function drawTo(target?: Target) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target?.framebuffer ?? null)
    gl.viewport(
      0,
      0,
      target?.width ?? canvas.width,
      target?.height ?? canvas.height
    )
    gl.disable(gl.BLEND)
  }

  const buffers = new Map<string, Target>()
  /** Float buffer a scene draws into before post processing, kept until the size changes */
  function sceneBuffer(key: string, width: number, height: number) {
    const existing = buffers.get(key)
    if (existing?.width === width && existing.height === height) return existing
    existing?.dispose()
    const buffer = createTarget(width, height, { float: true, mipmaps: true })
    buffers.set(key, buffer)
    return buffer
  }

  let postProgram: Program | undefined
  function postProcess(
    scene: Target,
    target: Target | undefined,
    options: PostOptions
  ) {
    scene.generateMipmaps()
    drawTo(target)
    postProgram ??= createProgram(post)
    postProgram
      .use()
      .set({
        uScene: scene,
        uSize: [target?.width ?? canvas.width, target?.height ?? canvas.height],
        uGlow: options.glow ?? 0.5,
        // Behind a door the hall adds its own, twice would be noise
        uGrain: target ? 0 : (options.grain ?? 0.012),
        uTime: options.time ?? 0,
        uExposure: options.exposure ?? 1,
        uBottom: options.bottom ?? 1,
        uTop: options.top ?? 0,
        uDay: options.day ?? 0,
        uPage: options.page ?? [0, 0, 0]
      })
      .draw()
  }

  return {
    gl,
    canvas,
    warmUp,
    createProgram,
    createTexture,
    upload,
    createStack,
    createTarget,
    drawTo,
    sceneBuffer,
    postProcess,
    dispose() {
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }
}

/**
 * The same layer, but it remembers every texture made through it, so that a
 * scene can be thrown away while the others stay.
 */
export function createScope(gfx: Gfx): Gfx & { release(): void } {
  const textures: WebGLTexture[] = []
  const targets: Target[] = []
  return {
    ...gfx,
    createTexture(color) {
      const texture = gfx.createTexture(color)
      textures.push(texture)
      return texture
    },
    createStack(...size) {
      const stack = gfx.createStack(...size)
      textures.push(stack.texture)
      return stack
    },
    createTarget(...options) {
      const target = gfx.createTarget(...options)
      targets.push(target)
      return target
    },
    release() {
      textures.forEach((texture) => gfx.gl.deleteTexture(texture))
      targets.forEach((target) => target.dispose())
    }
  }
}
