// Plant.id hastalıkları çoğunlukla etkenin bilimsel adıyla döndürür
// (gerçek denemede külleme için "Erysiphaceae" geldi), bizim tablomuzda ise yaygın İngilizce ad var.
// Bu liste ikisini bağlar. Anahtar: diseases.external_api_name
// Değerler: cins, familya, takım ya da tam tür adı. Yalnızca bir hastalığa açıkça bağlanabilen adlar yazılır;
// genel gruplar ("Fungi", "Insecta") bilerek yoktur, yoksa yanlış teşhis üretir.
module.exports = {
  'Powdery mildew': [
    'Erysiphaceae', 'Erysiphales', 'Erysiphe', 'Podosphaera', 'Golovinomyces', 'Sphaerotheca',
    'Oidium', 'Leveillula', 'Blumeria', 'Uncinula', 'Microsphaera',
  ],
  'Downy mildew': ['Peronosporaceae', 'Peronospora', 'Plasmopara', 'Pseudoperonospora', 'Bremia'],
  'Gray mold': ['Botrytis'],
  'Root rot': ['Pythium', 'Phytophthora', 'Rhizoctonia', 'Armillaria'],
  'Leaf spot': ['Cercospora', 'Septoria', 'Phyllosticta', 'Mycosphaerella', 'Alternaria'],
  Rust: [
    'Pucciniales', 'Uredinales', 'Pucciniaceae', 'Puccinia', 'Uromyces', 'Phragmidium',
    'Gymnosporangium', 'Melampsora', 'Hemileia',
  ],
  'Leaf blight': ['Phytophthora infestans'],
  'Spider mites': ['Tetranychidae', 'Tetranychus', 'Panonychus'],
  Aphids: ['Aphididae', 'Aphidoidea', 'Aphis', 'Myzus', 'Macrosiphum'],
  Mealybugs: ['Pseudococcidae', 'Pseudococcus', 'Planococcus'],
  Whitefly: ['Aleyrodidae', 'Trialeurodes', 'Bemisia'],
  'Fusarium wilt': ['Fusarium'],
  'Scale insects': ['Coccoidea', 'Coccidae', 'Diaspididae'],
  'Olive peacock spot': [
    'Venturia oleaginea', 'Spilocaea oleaginea', 'Spilocaea oleagina',
    'Cycloconium oleagineum', 'Fusicladium oleagineum',
  ],
};
