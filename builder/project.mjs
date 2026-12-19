import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { crc32 } from 'node:zlib'

export const digest = (data) => createHash('sha256').update(data).digest('hex')
export class BuildInput extends Error {}
export function requireInput(value, message) {
  if (!value) throw new BuildInput(message)
}
export function validateName(name) {
  requireInput(
    typeof name === 'string' &&
      /^[A-Za-z][A-Za-z0-9]{1,31}$/.test(name) &&
      name.toLowerCase() !== 'mobylahchecks',
    'Use 2–32 letters or digits, starting with a letter.',
  )
}
export function validateSource(file, text) {
  requireInput(
    typeof file === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,47}\.swift$/.test(file),
    'Supply a simple Swift filename.',
  )
  requireInput(
    typeof text === 'string' &&
      text.trim() &&
      !text.includes('\0') &&
      Buffer.byteLength(text) <= 49152 &&
      text.isWellFormed(),
    'Only UTF-8 Swift source up to 48 KiB is accepted.',
  )
}
// Deterministic stored ZIP. All paths are generated, every entry is a regular file.
function zip(files) {
  const body = [],
    directory = []
  let offset = 0,
    size = 0
  for (const [path, text] of Object.entries(files)) {
    const name = Buffer.from(path),
      data = Buffer.from(text),
      local = Buffer.alloc(30),
      central = Buffer.alloc(46)
    local.writeUInt32LE(0x04034b50)
    local.writeUInt16LE(20, 4)
    local.writeUInt16LE(33, 12)
    local.writeUInt32LE(crc32(data), 14)
    local.writeUInt32LE(data.length, 18)
    local.writeUInt32LE(data.length, 22)
    local.writeUInt16LE(name.length, 26)
    central.writeUInt32LE(0x02014b50)
    central.writeUInt16LE(0x0314, 4)
    local.copy(central, 6, 4, 30)
    central.writeUInt32LE(0o100644 * 65536, 38)
    central.writeUInt32LE(offset, 42)
    body.push(local, name, data)
    directory.push(central, name)
    offset += local.length + name.length + data.length
    size += central.length + name.length
  }
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50)
  end.writeUInt16LE(directory.length / 2, 8)
  end.writeUInt16LE(directory.length / 2, 10)
  end.writeUInt32LE(size, 12)
  end.writeUInt32LE(offset, 16)
  return Buffer.concat([...body, ...directory, end])
}

export function packageProject(name, sources, tests) {
  validateName(name)
  const names = Object.keys(sources).sort()
  requireInput(
    names.length && names.length <= 24 && new Set(names.map((s) => s.toLowerCase())).size === names.length,
    'Use 1–24 distinct Swift files.',
  )
  for (const path of names) validateSource(path, sources[path])
  requireInput(
    names.reduce((n, p) => n + Buffer.byteLength(sources[p]), 0) <= 262144,
    'Source limit is 256 KiB.',
  )
  requireInput(
    names.some((p) => /@main\b/.test(sources[p])),
    'Add a Swift @main app before packaging.',
  )
  const objects = [],
    key = (s) => digest(s).slice(0, 24).toUpperCase()
  function add(s, v) {
    objects.push(key(s) + ' = { ' + v + ' };')
    return key(s)
  }
  function config(label, settings) {
    const ids = ['Debug', 'Release'].map((mode) =>
      add(
        label + mode,
        'isa = XCBuildConfiguration; name = ' +
          mode +
          '; buildSettings = { ' +
          settings +
          ' SWIFT_OPTIMIZATION_LEVEL = "' +
          (mode === 'Release' ? '-O' : '-Onone') +
          '"; };',
      ),
    )
    return add(
      label,
      'isa = XCConfigurationList; buildConfigurations = (' +
        ids.join(',') +
        ',); defaultConfigurationIsVisible = 0; defaultConfigurationName = Debug;',
    )
  }
  const refs = [],
    builds = [],
    files = {}
  for (const p of names) {
    files['Sources/' + p] = sources[p]
    const file = add(
      p,
      'isa = PBXFileReference; lastKnownFileType = sourcecode.swift; path = "Sources/' +
        p +
        '"; sourceTree = "<group>";',
    )
    refs.push(file)
    builds.push(add('build/' + p, 'isa = PBXBuildFile; fileRef = ' + file + ';'))
  }
  const bundle = 'com.mobylah.build.' + name.toLowerCase()
  const pc = config(
    'projectSettings',
    'SDKROOT = iphonesimulator; SUPPORTED_PLATFORMS = iphonesimulator; IPHONEOS_DEPLOYMENT_TARGET = 17.0; SWIFT_VERSION = 6.0; CLANG_ENABLE_MODULES = YES; CODE_SIGN_IDENTITY = "-"; ENABLE_USER_SCRIPT_SANDBOXING = YES; ONLY_ACTIVE_ARCH = YES;',
  )
  const tc = config(
    'appSettings',
    'PRODUCT_NAME = "' +
      name +
      '"; PRODUCT_BUNDLE_IDENTIFIER = "' +
      bundle +
      '"; MARKETING_VERSION = 1.0; CURRENT_PROJECT_VERSION = 1; TARGETED_DEVICE_FAMILY = 1; GENERATE_INFOPLIST_FILE = YES; INFOPLIST_KEY_UILaunchScreen_Generation = YES; INFOPLIST_KEY_UIApplicationSceneManifest_Generation = YES; INFOPLIST_KEY_UISupportedInterfaceOrientations = UIInterfaceOrientationPortrait;',
  )
  const prod = add(
    'product',
    'isa = PBXFileReference; explicitFileType = wrapper.application; path = "' +
      name +
      '.app"; sourceTree = BUILT_PRODUCTS_DIR;',
  )
  validateTests(tests)
  const methods = tests.map(({ steps }, i) => {
    const encoded = Buffer.from(JSON.stringify(steps)).toString('base64')
    return (
      '    @MainActor\n    func testFlow' +
      (i + 1) +
      '() throws { try runSteps("' +
      encoded +
      '", number: ' +
      (i + 1) +
      ') }'
    )
  })
  files['UITests/Probe.swift'] = readFileSync(new URL('./Probe.swift', import.meta.url), 'utf8').replace(
    '    // GENERATED_TESTS',
    methods.join('\n\n'),
  )
  const uiConfig = config(
    'uiSettings',
    'PRODUCT_NAME = MobylahChecks; PRODUCT_BUNDLE_IDENTIFIER = "' +
      bundle +
      '.checks"; GENERATE_INFOPLIST_FILE = YES; TARGETED_DEVICE_FAMILY = 1; TEST_TARGET_NAME = "' +
      name +
      '";',
  )
  const uiProduct = add(
    'uiProduct',
    'isa = PBXFileReference; explicitFileType = wrapper.cfbundle; path = MobylahChecks.xctest; sourceTree = BUILT_PRODUCTS_DIR;',
  )
  const probe = add(
    'uiSource',
    'isa = PBXFileReference; lastKnownFileType = sourcecode.swift; path = UITests/Probe.swift; sourceTree = "<group>";',
  )
  const testFile = add('testFile', 'isa = PBXBuildFile; fileRef = ' + probe + ';')
  const testPhase = add(
    'testPhase',
    'isa = PBXSourcesBuildPhase; buildActionMask = 2147483647; files = (' +
      testFile +
      ',); runOnlyForDeploymentPostprocessing = 0;',
  )
  const products = add(
    'products',
    'isa = PBXGroup; children = (' +
      prod +
      ',' +
      uiProduct +
      ',); name = Products; sourceTree = "<group>";',
  )
  const group = add(
    'group',
    'isa = PBXGroup; children = (' + [...refs, probe, products].join(',') + ',); sourceTree = "<group>";',
  )
  const src = add(
    'sources',
    'isa = PBXSourcesBuildPhase; buildActionMask = 2147483647; files = (' +
      builds.join(',') +
      ',); runOnlyForDeploymentPostprocessing = 0;',
  )
  const target = add(
    'target',
    'isa = PBXNativeTarget; buildConfigurationList = ' +
      tc +
      '; buildPhases = (' +
      src +
      ',); buildRules = (); dependencies = (); name = "' +
      name +
      '"; productName = "' +
      name +
      '"; productReference = ' +
      prod +
      '; productType = "com.apple.product-type.application";',
  )
  const proxy = add(
    'proxy',
    'isa = PBXContainerItemProxy; containerPortal = ' +
      key('project') +
      '; proxyType = 1; remoteGlobalIDString = ' +
      target +
      '; remoteInfo = "' +
      name +
      '";',
  )
  const dep = add(
    'dependency',
    'isa = PBXTargetDependency; target = ' + target + '; targetProxy = ' + proxy + ';',
  )
  const ui = add(
    'testTarget',
    'isa = PBXNativeTarget; buildConfigurationList = ' +
      uiConfig +
      '; buildPhases = (' +
      testPhase +
      ',); buildRules = (); dependencies = (' +
      dep +
      ',); name = MobylahChecks; productName = MobylahChecks; productReference = ' +
      uiProduct +
      '; productType = "com.apple.product-type.bundle.ui-testing";',
  )
  const root = add(
    'project',
    'isa = PBXProject; buildConfigurationList = ' +
      pc +
      '; compatibilityVersion = "Xcode 14.0"; developmentRegion = en; knownRegions = (en,Base,); mainGroup = ' +
      group +
      '; productRefGroup = ' +
      products +
      '; projectDirPath = ""; projectRoot = ""; targets = (' +
      target +
      ',' +
      ui +
      ',);',
  )
  files[name + '.xcodeproj/project.pbxproj'] =
    '// !$*UTF8*$!\n{ archiveVersion = 1; classes = {}; objectVersion = 56; objects = {\n' +
    objects.join('\n') +
    '\n}; rootObject = ' +
    root +
    '; }\n'
  const ref =
    '<BuildableReference BuildableIdentifier="primary" BlueprintIdentifier="' +
    target +
    '" BuildableName="' +
    name +
    '.app" BlueprintName="' +
    name +
    '" ReferencedContainer="container:' +
    name +
    '.xcodeproj"/>'
  const testRef =
    '<BuildableReference BuildableIdentifier="primary" BlueprintIdentifier="' +
    ui +
    '" BuildableName="MobylahChecks.xctest" BlueprintName="MobylahChecks" ReferencedContainer="container:' +
    name +
    '.xcodeproj"/>'
  files[name + '.xcodeproj/xcshareddata/xcschemes/' + name + '.xcscheme'] =
    '<?xml version="1.0" encoding="UTF-8"?><Scheme version="1.7">' +
    '<BuildAction parallelizeBuildables="YES" buildImplicitDependencies="YES"><BuildActionEntries>' +
    '<BuildActionEntry buildForTesting="YES" buildForRunning="YES" buildForProfiling="YES" buildForArchiving="YES" buildForAnalyzing="YES">' +
    ref +
    '</BuildActionEntry>' +
    '<BuildActionEntry buildForTesting="YES" buildForRunning="NO" buildForProfiling="NO" buildForArchiving="NO" buildForAnalyzing="NO">' +
    testRef +
    '</BuildActionEntry>' +
    '</BuildActionEntries></BuildAction><TestAction buildConfiguration="Debug" shouldUseLaunchSchemeArgsEnv="YES">' +
    '<Testables><TestableReference skipped="NO" parallelizable="NO">' +
    testRef +
    '</TestableReference></Testables></TestAction>' +
    '<LaunchAction buildConfiguration="Debug" launchStyle="0"><BuildableProductRunnable runnableDebuggingMode="0">' +
    ref +
    '</BuildableProductRunnable></LaunchAction></Scheme>'
  files['plan.json'] = JSON.stringify({ name, tests }, null, 2) + '\n'
  const archive = zip(files)
  return { name, bundle, archive, sha256: digest(archive), bytes: archive.length, files }
}

export function validateTests(tests) {
  const string = (s, max) =>
    typeof s === 'string' && s.length <= max && s.trim() && s.isWellFormed() && !/[\p{Cc}\p{Cf}]/u.test(s)
  requireInput(Array.isArray(tests) && tests.length >= 1 && tests.length <= 4, 'Supply 1–4 UI tests.')
  let shots = tests.length
  for (const test of tests) {
    requireInput(
      test && string(test.name, 64) && Object.keys(test).every((k) => ['name', 'steps'].includes(k)),
      'Name each UI test.',
    )
    const { steps } = test
    requireInput(
      Array.isArray(steps) && steps.length && steps.length <= 16 && steps.at(-1)?.action === 'expect',
      'End each test with an exact visible label expectation (maximum 16 steps).',
    )
    for (const step of steps) {
      const op = step?.action
      const targeted = ['tap', 'type', 'expect'].includes(op)
      requireInput(targeted || ['swipeUp', 'swipeDown', 'capture'].includes(op), 'Unknown action.')
      requireInput(
        Object.keys(step).every((k) => ['action', 'text', 'target'].includes(k)),
        'Unknown step field.',
      )
      requireInput(
        targeted ? string(step.target, 160) : step.target === undefined,
        'Specify a label or identifier for tap/type and a visible label for expect.',
      )
      requireInput(
        op === 'type' ? string(step.text, 120) : step.text === undefined,
        'Only type steps accept input text.',
      )
      if (op === 'expect' || op === 'capture') shots++
    }
  }
  requireInput(shots <= 12, 'At most 12 snapshots including launches and expectations.')
}
