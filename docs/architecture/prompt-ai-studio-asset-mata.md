# Prompt AI Studio — Lengkapi Asset Mata Terpusat NawakAi (branch feat/timeline-global-eyes)

PERTAMA: sync ke branch `feat/timeline-global-eyes` terbaru di repo itsmeferry/NawakAi, catat commit HEAD branch itu dan versi (basis main 99e6a1d v0.12.0-rc/Build 133). Jika branch/main sudah bergerak dari itu, berhenti dan laporkan dulu sebelum bekerja.

Siapa mengerjakan apa: Muse sudah mengerjakan kode timeline + mengarahkan semua pemakai mata ke lokasi resmi. Tugasmu HANYA file biner asset + penghapusan folder duplikat di branch yang sama. JANGAN merge, JANGAN bump versi, JANGAN rilis APK.

## Tugas

1. Dari `NawakAi_Eyes_Pack_27.zip` (27 ekspresi), salin SELURUH isi pack ke lokasi resmi tunggal:
   `web/public/assets/nawakai/eyes/{webp-white,webp-navy,png-white,png-navy}/`
   plus `README.md`, `manifest.json`, `preview_sheet.png` di `web/public/assets/nawakai/eyes/`.
   Total akhir harus 111 file. File yang sudah ada (8 webp-white + 8 webp-navy, README, manifest) jangan diduplikasi; pastikan isinya sama dengan tabel hash di bawah.
2. Verifikasi SHA-256 setiap file cocok dengan tabel di bawah.
3. Setelah 111 file terverifikasi lengkap, HAPUS folder lama `web/public/assets/nawak-eyes/` (27 WebP putih duplikat). Jangan hapus sebelum langkah 2 lolos.
4. Jangan membuat folder mata lain (termasuk `eyes-thinking/`). Jangan mengubah kode.
5. Jalankan `cd web && npm test` dan `npm run build` — harus 0 error (tes timeline memeriksa file mata di lokasi resmi).
6. Commit & push ke branch `feat/timeline-global-eyes` yang sama, lalu laporkan: jumlah file akhir, hasil verifikasi hash, folder lama terhapus atau belum, hasil tes/build.

## Tabel SHA-256 pack (111 file)

| Path tujuan | Bytes | SHA-256 |
|---|---:|---|
| `web/public/assets/nawakai/eyes/README.md` | 695 | `2644a3ec65b824f7cc530af5a850524eebdd665be69b8969a0a14abd6a09534c` |
| `web/public/assets/nawakai/eyes/manifest.json` | 9495 | `a0412dc52d2502168e49949f02f82c9c422dcdb856ff3534e5e76cfb163e92bb` |
| `web/public/assets/nawakai/eyes/png-navy/01_happy_squish.png` | 6510 | `d6391b5237704b3765b67e3ddde7352a11b2450442346d7b5ee3c2b110de07bc` |
| `web/public/assets/nawakai/eyes/png-navy/02_curious_lean.png` | 7018 | `8e134a9a266c5f7d937ee367a43d6846a05d714c932517c3d9c44219812cc4aa` |
| `web/public/assets/nawakai/eyes/png-navy/03_excited_tall.png` | 6298 | `937cfa14be1b5acc86dcf9f142174b8938c39b347833354a87303f74274c99a2` |
| `web/public/assets/nawakai/eyes/png-navy/04_cheeky_wink.png` | 7232 | `4f61a1993849d07fe5504b4101ccb2908412d628c0ba3c57f6a5166d3c263b31` |
| `web/public/assets/nawakai/eyes/png-navy/05_goofy_cross_eyes.png` | 7801 | `3370664fb83f06583196e4308b32c01f69275f78cf8724551d50edf9268ad3e6` |
| `web/public/assets/nawakai/eyes/png-navy/06_focused_squint.png` | 5643 | `9a2197154a4b21c0926c6fae2f968cfab5f67f5013fa8b2dedde851b432a3b7f` |
| `web/public/assets/nawakai/eyes/png-navy/07_dancing_happy.png` | 6011 | `b5e252cb7b4c66f4df6a6fc241ea23b63067797ab661c33053f738f4ce5d27d9` |
| `web/public/assets/nawakai/eyes/png-navy/08_alert_peek.png` | 8460 | `df104eb168de7009ee53d89f815ec59fe31c53a8c1d5a8226cf256495fd35977` |
| `web/public/assets/nawakai/eyes/png-navy/09_cozy_half_lidded.png` | 4800 | `450094643d722db0eff2bde725937516dacc2a84167ef6f51609614238cd34e9` |
| `web/public/assets/nawakai/eyes/png-navy/10_joyful_hop.png` | 6554 | `556de43c875def78e73a4056b2b0207e783a431ac66da56e7b1f44d4c672c120` |
| `web/public/assets/nawakai/eyes/png-navy/11_playful_wink_tilt.png` | 7284 | `001256a89bd91e4207c84779a9ef7b173c41f73865b264d07298c3c39f6332f7` |
| `web/public/assets/nawakai/eyes/png-navy/12_relaxed_puddle.png` | 5573 | `8e56de60298fa2159c940a570c83f252ebe920de8d8fa59768b40f8b2a3be85b` |
| `web/public/assets/nawakai/eyes/png-navy/13_surprised_wide.png` | 7995 | `fff23faa80bd0e04e91f849321092084b6a99f2891dc098c8d90e51da66da249` |
| `web/public/assets/nawakai/eyes/png-navy/14_curious_up_peek.png` | 7315 | `517df329c0cc1b2e3ea235f52d791e77e44b43b316eae2ffb932181b2ba6641a` |
| `web/public/assets/nawakai/eyes/png-navy/15_proud_steady.png` | 7318 | `22b264aa017a728d6ea237680cd80f36cd815b6a573df61f190eaba9bec13d96` |
| `web/public/assets/nawakai/eyes/png-navy/16_laughing_out_loud.png` | 8353 | `d55547dbde0315c6dd952027e08e4f4895c9416d9b41f5dad6e7aebe03fd2cad` |
| `web/public/assets/nawakai/eyes/png-navy/17_shy_bashful.png` | 7093 | `83663b5dd0169c6ecc3a84f3fa7c46e454e24fb1496fffa84e2d3eb94a047d57` |
| `web/public/assets/nawakai/eyes/png-navy/18_excited_diagonal_jump.png` | 7917 | `5bcda9170fab4c6e2aa95059b76050d295518594ae6f4f2e7dbff60028a4b174` |
| `web/public/assets/nawakai/eyes/png-navy/19_deep_thinking.png` | 6395 | `75ef2b55391546fb61fc1c7d6a26c781259679adeae950bf75ebb24b717536a3` |
| `web/public/assets/nawakai/eyes/png-navy/20_speedy_determined.png` | 7901 | `f5e24837ffcda0a116a04f480ed797c1b722321f1bb888f34d896f00975a5aab` |
| `web/public/assets/nawakai/eyes/png-navy/21_goofy_mismatched.png` | 6810 | `9503d39fdfa44ef58d3258b9df4267fb1995871477ee431b65725a79c999ec5c` |
| `web/public/assets/nawakai/eyes/png-navy/22_aha_alert.png` | 7079 | `4704d182304c1d74338c47546137936d78b360b5e51470f08be06cbcb1504027` |
| `web/public/assets/nawakai/eyes/png-navy/23_cool_smug.png` | 6350 | `2a0832bebdf1c93b2327fcffe54bc203f5fc4b47d13c62d98dccf45d6dc96916` |
| `web/public/assets/nawakai/eyes/png-navy/24_chubby_bounce.png` | 6638 | `0cd2af38ad82c974564aa899093106fb690a67cb59643e00009dd8b4e023e123` |
| `web/public/assets/nawakai/eyes/png-navy/25_sneaky_side_peek.png` | 3377 | `2c69be0c20fff6dcde75ecb9960d73cf89f978cdf86b2905d2fd7687f226c0cf` |
| `web/public/assets/nawakai/eyes/png-navy/26_laser_focused.png` | 5037 | `dbb2904c7b5e0bc5a02f43379e7a9d6b7571b2024fa3f2d2f2fca321388ebbac` |
| `web/public/assets/nawakai/eyes/png-navy/27_blissful_smile.png` | 7475 | `2b3a4b0f6ec5643430617c90101e5e83bb9a1403993069280c550b4d3dfcedc8` |
| `web/public/assets/nawakai/eyes/png-white/01_happy_squish.png` | 6340 | `36895775086439b3467ed2810b49d01f96fc6cfe4053a8e9ff924552fa06742e` |
| `web/public/assets/nawakai/eyes/png-white/02_curious_lean.png` | 7153 | `f1e5174281e157072f8afbe2919ce64ecf1191d5a8e39f586a5bcdebe1df4013` |
| `web/public/assets/nawakai/eyes/png-white/03_excited_tall.png` | 6113 | `429bba599eefe8531b48d92b65aa0571f10e52d3ae12b563deb41a5d4da930e9` |
| `web/public/assets/nawakai/eyes/png-white/04_cheeky_wink.png` | 7312 | `270bc742a586ddc00c9febfeb1dbe59e80b30b482e87b5a1c27b0df3f7df85d6` |
| `web/public/assets/nawakai/eyes/png-white/05_goofy_cross_eyes.png` | 7817 | `c25fce6b4cf4396521b56470435f59e0fe40c23cb047126f44546fcaea57903e` |
| `web/public/assets/nawakai/eyes/png-white/06_focused_squint.png` | 5553 | `2fd7de476ac9b0585ca596ac7e6b913a4e6c0fb711e02ce9b58c4dde318099b8` |
| `web/public/assets/nawakai/eyes/png-white/07_dancing_happy.png` | 5940 | `1cecd357afd18ba69f1f1e8db59b0162928a479763ae9dd4d1739934c954a6f9` |
| `web/public/assets/nawakai/eyes/png-white/08_alert_peek.png` | 8652 | `191ee1e565ecd31d2fef6bc1711e106cd7fcd0c49529f724e2c2bdc1014372c0` |
| `web/public/assets/nawakai/eyes/png-white/09_cozy_half_lidded.png` | 4687 | `8c6483a2064128233473e05989e4b1ff89901bc4bc09862a42200d5c830cc61c` |
| `web/public/assets/nawakai/eyes/png-white/10_joyful_hop.png` | 6416 | `f25841e260ab64615117d13c79fbe6ba8f15d5f30bf0920502c382578b122c1b` |
| `web/public/assets/nawakai/eyes/png-white/11_playful_wink_tilt.png` | 7373 | `4ad0bd0460212d065830410f4955bc38b4a4dab164cd0c9809d79c51665c79e7` |
| `web/public/assets/nawakai/eyes/png-white/12_relaxed_puddle.png` | 5394 | `b2009bea77813612ad3305afff235b397def2fa19beb1539efd988f8b8085132` |
| `web/public/assets/nawakai/eyes/png-white/13_surprised_wide.png` | 7887 | `45e0413cc82819208a74cc899f54666d18b97f06a04f20d4b512b00fede24de9` |
| `web/public/assets/nawakai/eyes/png-white/14_curious_up_peek.png` | 7400 | `f394669f81f2112c4a6f76ce5e022e6676f293961600df47ba8a75a1ec23afa6` |
| `web/public/assets/nawakai/eyes/png-white/15_proud_steady.png` | 7132 | `29860478c9013afed85a200ad39d72915b1fabc586b6a18ccdd5601a6c3657dc` |
| `web/public/assets/nawakai/eyes/png-white/16_laughing_out_loud.png` | 7888 | `7c1c08684f472cbb5a63db16c3d44dae96578643f5e029888847a24096a778b0` |
| `web/public/assets/nawakai/eyes/png-white/17_shy_bashful.png` | 6748 | `3a3190e821141f355c4e5dfa99ed485af02b8bfb35a4867fd90fa09a83ebb708` |
| `web/public/assets/nawakai/eyes/png-white/18_excited_diagonal_jump.png` | 8014 | `bd9ac7f21c68f0110ed6be13f734dd99089b5979b496ad73c9604895b37eb9c9` |
| `web/public/assets/nawakai/eyes/png-white/19_deep_thinking.png` | 6419 | `5b7ae7392210c8b78e5ca5c91df6785f2f4948f92766f6d7b50b7dfc3cde55cb` |
| `web/public/assets/nawakai/eyes/png-white/20_speedy_determined.png` | 7907 | `ec624722cbaf780636195cd1c0025b336ce160a3476b822e731b6cda775d0baa` |
| `web/public/assets/nawakai/eyes/png-white/21_goofy_mismatched.png` | 6672 | `d7e780ff66a1c758d8e05aae1cd37e66793f093f740bb354c6f8dd6b3ad96d04` |
| `web/public/assets/nawakai/eyes/png-white/22_aha_alert.png` | 6924 | `43d8839830877bc0b9abe7b37fcfc89ec0e1b5e05cd11b4420400204157ed6ef` |
| `web/public/assets/nawakai/eyes/png-white/23_cool_smug.png` | 6338 | `520bfc49362a9925b46dec655b16411f7179f8ad48ef38cf7eb5a44917a6fa42` |
| `web/public/assets/nawakai/eyes/png-white/24_chubby_bounce.png` | 6560 | `bf1349185c1488cea315394192ea7d815e19ce8220cd277c483283d8a0bf3f38` |
| `web/public/assets/nawakai/eyes/png-white/25_sneaky_side_peek.png` | 3328 | `017ec9e6ef0574f4a4e4345721a5a408474abf90af780f20a17572fd0e72759b` |
| `web/public/assets/nawakai/eyes/png-white/26_laser_focused.png` | 4951 | `352cfa9fabe2e726270727323a87152ea825124fb44bcddf5fc60a92f31725c1` |
| `web/public/assets/nawakai/eyes/png-white/27_blissful_smile.png` | 7293 | `b49b044eaec28a66f2057765cefdedbcb01dd3d4372cf58b6e79219b08f2c0d1` |
| `web/public/assets/nawakai/eyes/preview_sheet.png` | 163202 | `be6a2b3e41bacb5f5d1224733f0039deea778216a4756bcfc27872a5d97e25db` |
| `web/public/assets/nawakai/eyes/webp-navy/01_happy_squish.webp` | 3138 | `6b896d9ef95d81f55a8d1c6e588966d3ffa9830c10469432876e5671f68147ce` |
| `web/public/assets/nawakai/eyes/webp-navy/02_curious_lean.webp` | 3422 | `c858ea0db6fbf94f2390fde3b747af8acc5db2650fe7b0abe0451b2152cde20a` |
| `web/public/assets/nawakai/eyes/webp-navy/03_excited_tall.webp` | 3136 | `a67acc908a1c8cf930a45ce54f37ce2d79ed56c927d6e683e0d082a738e3491f` |
| `web/public/assets/nawakai/eyes/webp-navy/04_cheeky_wink.webp` | 3400 | `bc868b5770f75b9d8e9467a2506ba3c3934b55b2ade9273affef9a9843d587d4` |
| `web/public/assets/nawakai/eyes/webp-navy/05_goofy_cross_eyes.webp` | 3708 | `48358c4c2c9b07f6efae7e2300c548ed0493ee06bee92d9edf2be8abc57d3620` |
| `web/public/assets/nawakai/eyes/webp-navy/06_focused_squint.webp` | 2938 | `16406d6c7820d4656ba7a49db69851537496c442593d8e0bba86ed21be4b2338` |
| `web/public/assets/nawakai/eyes/webp-navy/07_dancing_happy.webp` | 2758 | `c2c73b88d0365bc44eea60ee77979ab1749fd6ddb874a91ab32932d2dd39f3c7` |
| `web/public/assets/nawakai/eyes/webp-navy/08_alert_peek.webp` | 4162 | `17e8c28ec89221e241c3f0cfbaab46ed08dcc8b0515381da1648fa3e120acdac` |
| `web/public/assets/nawakai/eyes/webp-navy/09_cozy_half_lidded.webp` | 2290 | `e8f4ca63386588b3aa96212a98b5a105d2270d7f7207c754800f5b61abb59d09` |
| `web/public/assets/nawakai/eyes/webp-navy/10_joyful_hop.webp` | 3208 | `3d3400ad8e19b27015356093ec25488c9617f5bdb1ec45f08e3e1480e504c672` |
| `web/public/assets/nawakai/eyes/webp-navy/11_playful_wink_tilt.webp` | 3396 | `6008a82110ec340bf45cfb68bef12b9db53e2f9847fa49431be1a8626f2c3f38` |
| `web/public/assets/nawakai/eyes/webp-navy/12_relaxed_puddle.webp` | 2634 | `d3dace39fcebf7fcc50dc45d1f3d28e5ffb67c31cf77d4fb2749bbe2b0806364` |
| `web/public/assets/nawakai/eyes/webp-navy/13_surprised_wide.webp` | 4022 | `cbc49e8ed911e851e2c76799cd9db34219aa07c1b91cc530dd2363f0d207193b` |
| `web/public/assets/nawakai/eyes/webp-navy/14_curious_up_peek.webp` | 3498 | `c4678136b35cd93fc9022fffa73efc125aaf09d405a57eee55184726b3a22170` |
| `web/public/assets/nawakai/eyes/webp-navy/15_proud_steady.webp` | 3694 | `bdd353190562060b3d3c46e591d66933cdeb7ecf0c71238cb57f4b5be02284b6` |
| `web/public/assets/nawakai/eyes/webp-navy/16_laughing_out_loud.webp` | 3614 | `3514d13c70f35257846d69692036ca8043dd8d97de336af5f8207260848817f2` |
| `web/public/assets/nawakai/eyes/webp-navy/17_shy_bashful.webp` | 3358 | `33d51ce466b1f3d6e14cdf3de6bff6a8d2441b1f95db3ed487c6c23c391d7037` |
| `web/public/assets/nawakai/eyes/webp-navy/18_excited_diagonal_jump.webp` | 3758 | `18c77b81148e436c7fb0672026608b7bd3ce7d670fd2a2744543b9858b0afd83` |
| `web/public/assets/nawakai/eyes/webp-navy/19_deep_thinking.webp` | 3008 | `c667d96e052046680f5ed3a5a5531fef5bea7fee352ca54ebea7ad1ab662769c` |
| `web/public/assets/nawakai/eyes/webp-navy/20_speedy_determined.webp` | 3896 | `55193d2e608c8f65bfc5a8c2e6a1d1a4ea3c48ea0aad5cc835c03dbfb1098b6d` |
| `web/public/assets/nawakai/eyes/webp-navy/21_goofy_mismatched.webp` | 3252 | `3473b913367a0335c72cf2b720a66ac29e4363ce9714739fd72feb566bb0cade` |
| `web/public/assets/nawakai/eyes/webp-navy/22_aha_alert.webp` | 3534 | `879ed8e273cb2878cad98e28df8528c68ba728082e40c6f2879b91a51bcac88a` |
| `web/public/assets/nawakai/eyes/webp-navy/23_cool_smug.webp` | 2868 | `fa39a870e8da597fc7594eab0cf1cb502401b08eb0b84a437f9bdcd264c35e9a` |
| `web/public/assets/nawakai/eyes/webp-navy/24_chubby_bounce.webp` | 3234 | `e9a05b75b71a15c4dc77755fecd7bd36e4c326bc65c87285ca047949816d3c9e` |
| `web/public/assets/nawakai/eyes/webp-navy/25_sneaky_side_peek.webp` | 1554 | `45dde95adeda4c8bb44051fa3b522ffddb16750cc8cd82e93cc6bec40aaf9142` |
| `web/public/assets/nawakai/eyes/webp-navy/26_laser_focused.webp` | 2464 | `06f0b61d6e60bc5404c6fc5d678e2c2566b16e8fe2cf7d58ca91f9efad2d9fab` |
| `web/public/assets/nawakai/eyes/webp-navy/27_blissful_smile.webp` | 3664 | `84f1d12d94569f80fd6a0db03601bbbae1a6200f363e3b07a38380ae456a5e3e` |
| `web/public/assets/nawakai/eyes/webp-white/01_happy_squish.webp` | 3126 | `fa5400fa873091bb51ded2f66fc64d25f4e78d64121de2e44db05a4057a2f08b` |
| `web/public/assets/nawakai/eyes/webp-white/02_curious_lean.webp` | 3410 | `377ae3f2510090566c08a5d3e30ad5b74a2c27a01696eed4906c6feab35635af` |
| `web/public/assets/nawakai/eyes/webp-white/03_excited_tall.webp` | 3124 | `cd623074785d7887436436f672da3248d5ba4062b61bf569f60aeaf477a3af61` |
| `web/public/assets/nawakai/eyes/webp-white/04_cheeky_wink.webp` | 3388 | `20ecb3411ac6113249755d51647131b810f4315c0e2654425565dc21fe538380` |
| `web/public/assets/nawakai/eyes/webp-white/05_goofy_cross_eyes.webp` | 3696 | `7ddca54b60710242a823245e2277ff0d3da688c87be66b635a407639e93dcf6e` |
| `web/public/assets/nawakai/eyes/webp-white/06_focused_squint.webp` | 2926 | `d413e28e1367ffb50953a0b59fd9da61f12d83fdb9685f428e73f61653f39e39` |
| `web/public/assets/nawakai/eyes/webp-white/07_dancing_happy.webp` | 2746 | `67e70a88ea9e879528465e6f1ed7f12134f21eaa17e9827b69b4115b4e347643` |
| `web/public/assets/nawakai/eyes/webp-white/08_alert_peek.webp` | 4150 | `0cda9cecb4c9cecf6251968d7aa51594466ba4521840e0b187a1e0085adff8f8` |
| `web/public/assets/nawakai/eyes/webp-white/09_cozy_half_lidded.webp` | 2278 | `92c5fd6f603f61696684fdf3123c5bebb518245dd968613b1158e1f37a11b10c` |
| `web/public/assets/nawakai/eyes/webp-white/10_joyful_hop.webp` | 3196 | `9388372fce181036a7df01d0893a77863683e11d807f1e6708cd72ed32731970` |
| `web/public/assets/nawakai/eyes/webp-white/11_playful_wink_tilt.webp` | 3384 | `7daf080edffa32369dace7babd597087a1befd294ac8c86459f28f98e3fd78ad` |
| `web/public/assets/nawakai/eyes/webp-white/12_relaxed_puddle.webp` | 2622 | `40f0bf805eb93889d46eaee291be11050fa2d931aa16ea5045c916db2152a2af` |
| `web/public/assets/nawakai/eyes/webp-white/13_surprised_wide.webp` | 4008 | `6b5fc656fbabd1159afb0d281e09f6079121d594323895b60a6d9ca544771b3c` |
| `web/public/assets/nawakai/eyes/webp-white/14_curious_up_peek.webp` | 3486 | `47f2c675722ff81f7e5f5bfb947691a390a0c91d4573d7ef1c1651391f346b02` |
| `web/public/assets/nawakai/eyes/webp-white/15_proud_steady.webp` | 3682 | `4479eb977e4bb34e20b05b571bab51c35e5762a278191c65ea8fc7003324feb5` |
| `web/public/assets/nawakai/eyes/webp-white/16_laughing_out_loud.webp` | 3602 | `4019940f6f975dc1e63a13e4bcd48fd097c44e187f4b30da13bfe050040666e7` |
| `web/public/assets/nawakai/eyes/webp-white/17_shy_bashful.webp` | 3346 | `a79c75bcc9c021fe1c227be50bd0f168a9a11d5c12c409708acbd9ea5da47ab0` |
| `web/public/assets/nawakai/eyes/webp-white/18_excited_diagonal_jump.webp` | 3746 | `9b21db9158c93f45a1c2a09365161c876606e7f68656d837e80becc32eff6fd0` |
| `web/public/assets/nawakai/eyes/webp-white/19_deep_thinking.webp` | 2996 | `c4afc84f802d0508a0f161a43a360d03ed5015aec8910cab05a53201a84813b4` |
| `web/public/assets/nawakai/eyes/webp-white/20_speedy_determined.webp` | 3884 | `291c6d14efe13f848b398b7d415f847efc1bb3bde99a1a37a477303048ce6786` |
| `web/public/assets/nawakai/eyes/webp-white/21_goofy_mismatched.webp` | 3240 | `deea9b79990fad40bfe86f6efa9fa7b05f6541589fdd6fa0985c62d25a0987ca` |
| `web/public/assets/nawakai/eyes/webp-white/22_aha_alert.webp` | 3522 | `66effad536c0f27527ac2f686f615870860b84a5f51c47918077240c3e136106` |
| `web/public/assets/nawakai/eyes/webp-white/23_cool_smug.webp` | 2856 | `7914e03173194c561c1a9eaad9889a77b9e68493129d5af48337fd6b10b75a4b` |
| `web/public/assets/nawakai/eyes/webp-white/24_chubby_bounce.webp` | 3222 | `1e66ddb39061c001886eb290f9eee915a6d448346c2cd7a75673e9fc16517e9c` |
| `web/public/assets/nawakai/eyes/webp-white/25_sneaky_side_peek.webp` | 1540 | `319687dd4d5d9d08e50222f5742e83ef00a69f7c44eb26b8614a32e1c77a0fde` |
| `web/public/assets/nawakai/eyes/webp-white/26_laser_focused.webp` | 2452 | `d56ec7444e5a0c6e3586facd1a53b082cc8f1fdff2ba3de60650c035beac9cdd` |
| `web/public/assets/nawakai/eyes/webp-white/27_blissful_smile.webp` | 3652 | `a9e92f6a21af16c510771151aedd2c07267ed457be917eb72b4db86093877906` |
