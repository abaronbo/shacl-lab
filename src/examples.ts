// Example library. The core-constraint examples are taken from the SHACL 1.2
// Core specification (W3C Working Draft, 2026-08-28), lightly merged per
// constraint family. The first ones are restricted to features pySHACL 0.40.1
// implements and also run on shacler; the later groups show what only shacler
// (a SHACL 1.2 engine) supports. Every example is verified against each of its
// engines by tests/examples.spec.ts.
import {
  DEFAULT_OPTIONS,
  type Engine,
  type Format,
  type Options,
  type ShapesFormat,
} from './options';

export type Example = {
  name: string;
  group: string;
  // The engines that run this example. The first one is the engine the
  // example selects (options.engine).
  engines: Engine[];
  description: string;
  shapes: string;
  // 'sparql-rl' means the shapes pane holds a SPARQL-RL rule set instead of
  // shapes (shacler only).
  shapesFormat: ShapesFormat;
  data: string;
  dataFormat: Format;
  options: Options;
};

const PREFIXES = `@prefix ex: <http://example.org/ns#> .
@prefix sh: <http://www.w3.org/ns/shacl#> .
@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#> .

`;

const W3C_CORE_SHAPES = `${PREFIXES}ex:PersonShape
    a sh:NodeShape ;
    sh:targetClass ex:Person ;
    sh:property [
        sh:path ex:ssn ;
        sh:maxCount 1 ;
        sh:datatype xsd:string ;
        sh:pattern "^\\\\d{3}-\\\\d{2}-\\\\d{4}$" ;
    ] ;
    sh:property [
        sh:path ex:worksFor ;
        sh:class ex:Company ;
        sh:nodeKind sh:IRI ;
    ] ;
    sh:closed true ;
    sh:ignoredProperties ( rdf:type ) .
`;

const W3C_CORE_DATA = `${PREFIXES}ex:Alice
    a ex:Person ;
    ex:ssn "987-65-432A" .

ex:Bob
    a ex:Person ;
    ex:ssn "123-45-6789" ;
    ex:ssn "124-35-6789" .

ex:Calvin
    a ex:Person ;
    ex:birthDate "1971-07-07"^^xsd:date ;
    ex:worksFor ex:UntypedCompany .
`;

const CLASS_SHAPES = `${PREFIXES}ex:ClassExampleShape
    a sh:NodeShape ;
    sh:targetNode ex:Bob, ex:Alice, ex:Carol ;
    sh:property ex:ClassExampleShape-address .

ex:ClassExampleShape-address
    a sh:PropertyShape ;
    sh:path ex:address ;
    sh:class ex:PostalAddress .
`;

const CLASS_DATA = `${PREFIXES}ex:Alice a ex:Person .
ex:Bob ex:address [ a ex:PostalAddress ; ex:city ex:Berlin ] .
ex:Carol ex:address [ ex:city ex:Cairo ] .
`;

const DATATYPE_SHAPES = `${PREFIXES}ex:DatatypeExampleShape
    a sh:NodeShape ;
    sh:targetNode ex:Alice, ex:Bob, ex:Carol ;
    sh:property ex:DatatypeExampleShape-age .

ex:DatatypeExampleShape-age
    a sh:PropertyShape ;
    sh:path ex:age ;
    sh:datatype xsd:integer .
`;

const DATATYPE_DATA = `${PREFIXES}ex:Alice ex:age "23"^^xsd:integer .
ex:Bob ex:age "twenty two" .
ex:Carol ex:age "23"^^xsd:int .
`;

const NODEKIND_SHAPES = `${PREFIXES}ex:NodeKindExampleShape
    a sh:NodeShape ;
    sh:targetObjectsOf ex:knows ;
    sh:nodeKind sh:IRI .
`;

const NODEKIND_DATA = `${PREFIXES}ex:Bob ex:knows ex:Alice .
ex:Alice ex:knows "Bob" .
`;

const CARDINALITY_SHAPES = `${PREFIXES}ex:MinCountExampleShape
    a sh:PropertyShape ;
    sh:targetNode ex:Alice, ex:Bob ;
    sh:path ex:name ;
    sh:minCount 1 .

ex:MaxCountExampleShape
    a sh:NodeShape ;
    sh:targetNode ex:Bob ;
    sh:property ex:MaxCountExampleShape-birthDate .

ex:MaxCountExampleShape-birthDate
    a sh:PropertyShape ;
    sh:path ex:birthDate ;
    sh:maxCount 1 .
`;

const CARDINALITY_DATA = `${PREFIXES}ex:Alice ex:name "Alice" .
ex:Bob ex:givenName "Bob"@en .
ex:Bob ex:birthDate "May 5th 1990" .
`;

const RANGE_SHAPES = `${PREFIXES}ex:NumericRangeExampleShape
    a sh:NodeShape ;
    sh:targetNode ex:Bob, ex:Alice, ex:Ted ;
    sh:property ex:NumericRangeExampleShape-age .

ex:NumericRangeExampleShape-age
    a sh:PropertyShape ;
    sh:path ex:age ;
    sh:minInclusive 0 ;
    sh:maxInclusive 150 .
`;

const RANGE_DATA = `${PREFIXES}ex:Bob ex:age 23 .
ex:Alice ex:age 220 .
ex:Ted ex:age "twenty one"@en .
`;

const STRING_SHAPES = `${PREFIXES}ex:PasswordExampleShape
    a sh:NodeShape ;
    sh:targetNode ex:Bob, ex:Alice ;
    sh:property ex:PasswordExampleShape-password .

ex:PasswordExampleShape-password
    a sh:PropertyShape ;
    sh:path ex:password ;
    sh:minLength 8 ;
    sh:maxLength 10 .

ex:PatternExampleShape
    a sh:NodeShape ;
    sh:targetNode ex:Bob, ex:Alice, ex:Carol ;
    sh:property ex:PatternExampleShape-bCode .

ex:PatternExampleShape-bCode
    a sh:PropertyShape ;
    sh:path ex:bCode ;
    sh:pattern "^B" ;    # starts with 'B'
    sh:flags "i" .       # Ignore case
`;

const STRING_DATA = `${PREFIXES}ex:Bob ex:password "123456789" .
ex:Alice ex:password "1234567890ABC" .

ex:Bob ex:bCode "b101" .
ex:Alice ex:bCode "B102" .
ex:Carol ex:bCode "C103" .
`;

const LANGUAGE_SHAPES = `${PREFIXES}ex:NewZealandLanguagesShape
    a sh:NodeShape ;
    sh:targetNode ex:Mountain, ex:Berg ;
    sh:property ex:NewZealandLanguagesShape-prefLabel .

ex:NewZealandLanguagesShape-prefLabel
    a sh:PropertyShape ;
    sh:path ex:prefLabel ;
    sh:languageIn ( "en" "mi" ) .

ex:UniqueLangExampleShape
    a sh:NodeShape ;
    sh:targetNode ex:Alice, ex:Bob ;
    sh:property ex:UniqueLangExampleShape-label .

ex:UniqueLangExampleShape-label
    a sh:PropertyShape ;
    sh:path ex:label ;
    sh:uniqueLang true .
`;

const LANGUAGE_DATA = `${PREFIXES}ex:Mountain
    ex:prefLabel "Mountain"@en ;
    ex:prefLabel "Hill"@en-nz ;
    ex:prefLabel "Maunga"@mi .

ex:Berg
    ex:prefLabel "Berg" ;
    ex:prefLabel "Berg"@de ;
    ex:prefLabel ex:BergLabel .

ex:Alice
    ex:label "Alice" ;
    ex:label "Alice"@en ;
    ex:label "Alice"@fr .

ex:Bob
    ex:label "Bob"@en ;
    ex:label "Bobby"@en .
`;

const PAIRS_SHAPES = `${PREFIXES}ex:EqualExampleShape
    a sh:NodeShape ;
    sh:targetNode ex:Bob ;
    sh:property ex:EqualExampleShape-firstName .

ex:EqualExampleShape-firstName
    a sh:PropertyShape ;
    sh:path ex:firstName ;
    sh:equals ex:givenName .

ex:DisjointExampleShape
    a sh:NodeShape ;
    sh:targetNode ex:USA, ex:Germany ;
    sh:property ex:DisjointExampleShape-prefLabel .

ex:DisjointExampleShape-prefLabel
    a sh:PropertyShape ;
    sh:path ex:prefLabel ;
    sh:disjoint ex:altLabel .
`;

const PAIRS_DATA = `${PREFIXES}ex:Bob
    ex:firstName "Bob" ;
    ex:givenName "Bob" .

ex:USA
    ex:prefLabel "USA" ;
    ex:altLabel "United States" .

ex:Germany
    ex:prefLabel "Germany" ;
    ex:altLabel "Germany" .
`;

const LOGICAL_SHAPES = `${PREFIXES}ex:NotExampleShape
    a sh:NodeShape ;
    sh:targetNode ex:InvalidInstance1 ;
    sh:not [
        a sh:PropertyShape ;
        sh:path ex:property ;
        sh:minCount 1 ;
    ] .

ex:SuperShape
    a sh:NodeShape ;
    sh:property [
        sh:path ex:property ;
        sh:minCount 1 ;
    ] .

ex:ExampleAndShape
    a sh:NodeShape ;
    sh:targetNode ex:ValidInstance, ex:InvalidInstance ;
    sh:and (
        ex:SuperShape
        [
            sh:path ex:property ;
            sh:maxCount 1 ;
        ]
    ) .

ex:OrConstraintExampleShape
    a sh:NodeShape ;
    sh:targetNode ex:Bob ;
    sh:or (
        [
            sh:path ex:firstName ;
            sh:minCount 1 ;
        ]
        [
            sh:path ex:givenName ;
            sh:minCount 1 ;
        ]
    ) .

ex:XoneConstraintExampleShape
    a sh:NodeShape ;
    sh:targetClass ex:Person ;
    sh:xone (
        [
            sh:property [
                sh:path ex:fullName ;
                sh:minCount 1 ;
            ]
        ]
        [
            sh:property [
                sh:path ex:firstName ;
                sh:minCount 1 ;
            ] ;
            sh:property [
                sh:path ex:lastName ;
                sh:minCount 1 ;
            ]
        ]
    ) .
`;

const LOGICAL_DATA = `${PREFIXES}ex:InvalidInstance1 ex:property "Some value" .

ex:ValidInstance
    ex:property "One" .

# Invalid: more than one property
ex:InvalidInstance
    ex:property "One" ;
    ex:property "Two" .

ex:Bob a ex:Person ;
    ex:firstName "Robert" ;
    ex:lastName "Coin" .

ex:Carla a ex:Person ;
    ex:fullName "Carla Miller" .

ex:Dory a ex:Person ;
    ex:firstName "Dory" ;
    ex:lastName "Dunce" ;
    ex:fullName "Dory Dunce" .
`;

const NODE_SHAPES = `${PREFIXES}ex:AddressShape
    a sh:NodeShape ;
    sh:property ex:AddressShape-postalCode .

ex:AddressShape-postalCode
    a sh:PropertyShape ;
    sh:path ex:postalCode ;
    sh:datatype xsd:string ;
    sh:maxCount 1 .

ex:PersonShape
    a sh:NodeShape ;
    sh:targetClass ex:Person ;
    sh:property ex:PersonShape-address .

ex:PersonShape-address
    a sh:PropertyShape ;
    sh:path ex:address ;
    sh:minCount 1 ;
    sh:node ex:AddressShape .
`;

const NODE_DATA = `${PREFIXES}ex:Bob a ex:Person ;
    ex:address ex:BobsAddress .

ex:BobsAddress
    ex:postalCode "1234" .

ex:Reto a ex:Person ;
    ex:address ex:RetosAddress .

ex:RetosAddress
    ex:postalCode 5678 .
`;

const QUALIFIED_SHAPES = `${PREFIXES}ex:QualifiedValueShapeExampleShape
    a sh:NodeShape ;
    sh:targetNode ex:QualifiedValueShapeExampleValidResource ;
    sh:property ex:QualifiedValueShapeExampleShape-parent .

ex:QualifiedValueShapeExampleShape-parent
    a sh:PropertyShape ;
    sh:path ex:parent ;
    sh:minCount 2 ;
    sh:maxCount 2 ;
    sh:qualifiedValueShape [
        sh:path ex:gender ;
        sh:hasValue ex:female ;
    ] ;
    sh:qualifiedMinCount 1 .
`;

const QUALIFIED_DATA = `${PREFIXES}ex:QualifiedValueShapeExampleValidResource
    ex:parent ex:John ;
    ex:parent ex:Jane .

ex:John
    ex:gender ex:male .

ex:Jane
    ex:gender ex:female .
`;

const CLOSED_SHAPES = `${PREFIXES}ex:ClosedShapeExampleShape
    a sh:NodeShape ;
    sh:targetNode ex:Alice, ex:Bob ;
    sh:closed true ;
    sh:ignoredProperties (rdf:type) ;
    sh:property [
        sh:path ex:firstName ;
    ] ;
    sh:property [
        sh:path ex:lastName ;
    ] .
`;

const CLOSED_DATA = `${PREFIXES}ex:Alice
    ex:firstName "Alice" .

ex:Bob
    ex:firstName "Bob" ;
    ex:middleInitial "J" .
`;

const HASVALUE_IN_SHAPES = `${PREFIXES}ex:StanfordGraduate
    a sh:NodeShape ;
    sh:targetNode ex:Alice ;
    sh:property ex:StanfordGraduate-alumniOf .

ex:StanfordGraduate-alumniOf
    a sh:PropertyShape ;
    sh:path ex:alumniOf ;
    sh:hasValue ex:Stanford .

ex:InExampleShape
    a sh:NodeShape ;
    sh:targetNode ex:RainbowPony ;
    sh:property ex:InExampleShape-color .

ex:InExampleShape-color
    a sh:PropertyShape ;
    sh:path ex:color ;
    sh:in ( ex:Pink ex:Purple ) .
`;

const HASVALUE_IN_DATA = `${PREFIXES}ex:Alice
    ex:alumniOf ex:Harvard ;
    ex:alumniOf ex:Stanford .

ex:RainbowPony ex:color ex:Pink .
`;

const SEVERITY_SHAPES = `${PREFIXES}ex:MyShape
    a sh:NodeShape ;
    sh:targetNode ex:MyInstance ;
    sh:property ex:MyShape-myProperty1 ;
    sh:property ex:MyShape-myProperty2 .

ex:MyShape-myProperty1
    # Violations of sh:minCount and sh:datatype are produced as warnings
    a sh:PropertyShape ;
    sh:path ex:myProperty ;
    sh:minCount 1 ;
    sh:datatype xsd:string ;
    sh:severity sh:Warning .

ex:MyShape-myProperty2
    # The default severity here is sh:Violation
    a sh:PropertyShape ;
    sh:path ex:myProperty ;
    sh:maxLength 10 ;
    sh:message "Too many characters"@en ;
    sh:message "Zu viele Zeichen"@de .
`;

const SEVERITY_DATA = `${PREFIXES}ex:MyInstance
    ex:myProperty "http://toomanycharacters"^^xsd:anyURI .
`;

const PATHS_SHAPES = `${PREFIXES}# Path syntax from the spec's property-paths section:
# [ sh:inversePath ex:parent ] is SPARQL's ^ex:parent.
ex:ParentShape
    a sh:NodeShape ;
    sh:targetNode ex:Alice, ex:Bob ;
    sh:property [
        sh:path [ sh:inversePath ex:parent ] ;
        sh:minCount 1 ;
        sh:name "children" ;
    ] .
`;

const PATHS_DATA = `${PREFIXES}ex:Carol ex:parent ex:Alice .
ex:Dave ex:parent ex:Alice .

# Nobody has ex:parent ex:Bob, so Bob violates minCount 1.
`;

// The sh:sparql example from the SHACL 1.2 SPARQL Extensions spec, with the
// abbreviated prefix declaration written out in full.
const SPARQL_CONSTRAINT_SHAPES = `${PREFIXES}ex:
    sh:declare [
        sh:prefix "ex" ;
        sh:namespace "http://example.org/ns#"^^xsd:anyURI ;
    ] .

ex:LanguageExampleShape
    a sh:NodeShape ;
    sh:targetClass ex:Country ;
    sh:sparql [
        a sh:SPARQLConstraint ;   # This triple is optional
        sh:message "Values are literals with German language tag." ;
        sh:prefixes ex: ;
        sh:select """
            SELECT $this (ex:germanLabel AS ?path) ?value
            WHERE {
                $this ex:germanLabel ?value .
                FILTER (!isLiteral(?value) || !langMatches(lang(?value), "de"))
            }
            """ ;
    ] .
`;

const SPARQL_CONSTRAINT_DATA = `${PREFIXES}ex:ValidCountry a ex:Country ;
    ex:germanLabel "Spanien"@de .

ex:InvalidCountry a ex:Country ;
    ex:germanLabel "Spain"@en .
`;

// The spec re-implements sh:pattern as a SPARQL-based constraint component;
// renamed into the ex: namespace so it does not clash with the built-in.
const SPARQL_COMPONENT_SHAPES = `${PREFIXES}ex:PatternConstraintComponent
    a sh:ConstraintComponent ;
    sh:parameter [
        sh:path ex:pattern ;
    ] ;
    sh:parameter [
        sh:path ex:flags ;
        sh:optional true ;
    ] ;
    sh:validator ex:hasPattern .

ex:hasPattern
    a sh:SPARQLAskValidator ;
    sh:message "Value does not match pattern {$pattern}" ;
    sh:ask """
        ASK {
            FILTER (!isBlank($value) &&
                IF(bound($flags), regex(str($value), $pattern, $flags), regex(str($value), $pattern)))
        }""" .

ex:CaseInsensitiveSearch
    a sh:NodeShape ;
    sh:targetClass ex:Record ;
    sh:property [
        sh:path ex:code ;
        ex:pattern "^[A-Z]{3}[0-9]{2}$" ;
        ex:flags "i" ;   # case-insensitive match
    ] .
`;

const SPARQL_COMPONENT_DATA = `${PREFIXES}ex:GoodRecord a ex:Record ;
    ex:code "abc12" .

ex:BadRecord a ex:Record ;
    ex:code "12345" .
`;

// The sh:TripleRule example from the SHACL-AF note, which is the rules
// vocabulary pySHACL implements.
const TRIPLE_RULE_SHAPES = `${PREFIXES}@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .

ex:Rectangle
    a rdfs:Class, sh:NodeShape ;
    rdfs:label "Rectangle" ;
    sh:property [
        sh:path ex:height ;
        sh:datatype xsd:integer ;
        sh:maxCount 1 ;
        sh:minCount 1 ;
        sh:name "height" ;
    ] ;
    sh:property [
        sh:path ex:width ;
        sh:datatype xsd:integer ;
        sh:maxCount 1 ;
        sh:minCount 1 ;
        sh:name "width" ;
    ] ;
    sh:rule [
        a sh:TripleRule ;
        sh:subject sh:this ;
        sh:predicate rdf:type ;
        sh:object ex:Square ;
        sh:condition ex:Rectangle ;
        sh:condition [
            sh:property [
                sh:path ex:width ;
                sh:equals ex:height ;
            ] ;
        ] ;
    ] .
`;

const TRIPLE_RULE_DATA = `${PREFIXES}ex:ExampleRectangle
    a ex:Rectangle ;
    ex:width 4 ;
    ex:height 4 .

ex:NonSquare
    a ex:Rectangle ;
    ex:width 2 ;
    ex:height 3 .
`;

// The sh:SPARQLFunction example from the SHACL-AF note: ex:multiply is
// declared as a SPARQL function and used by a rule to compute areas.
const SPARQL_FUNCTION_SHAPES = `${PREFIXES}@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .

ex:multiply
    a sh:SPARQLFunction ;
    rdfs:comment "Multiplies its two arguments $op1 and $op2." ;
    sh:parameter [
        sh:path ex:op1 ;
        sh:datatype xsd:integer ;
        sh:description "The first operand" ;
    ] ;
    sh:parameter [
        sh:path ex:op2 ;
        sh:datatype xsd:integer ;
        sh:description "The second operand" ;
    ] ;
    sh:returnType xsd:integer ;
    sh:prefixes ex: ;
    sh:select """
        SELECT ($op1 * $op2 AS ?result)
        WHERE {
        }
        """ .

ex:
    sh:declare [
        sh:prefix "ex" ;
        sh:namespace "http://example.org/ns#"^^xsd:anyURI ;
    ] .

ex:RectangleRulesShape
    a sh:NodeShape ;
    sh:targetClass ex:Rectangle ;
    sh:rule [
        a sh:SPARQLRule ;
        sh:prefixes ex: ;
        sh:construct """
            CONSTRUCT { $this ex:area ?area . }
            WHERE {
                $this ex:width ?width .
                $this ex:height ?height .
                BIND (ex:multiply(?width, ?height) AS ?area) .
            }
            """ ;
    ] .
`;

const SPARQL_FUNCTION_DATA = `${PREFIXES}ex:ExampleRectangle
    a ex:Rectangle ;
    ex:width 4 ;
    ex:height 5 .
`;

const SPARQL_TARGET_SHAPES = `@prefix ex: <http://example.org/> .
@prefix sh: <http://www.w3.org/ns/shacl#> .

ex:ManagerShape
  a sh:NodeShape ;
  sh:target [
    a sh:SPARQLTarget ;
    sh:select """
      SELECT ?this
      WHERE {
        ?this <http://example.org/role> "manager" .
      }
    """ ;
  ] ;
  sh:property [
    sh:path ex:reports ;
    sh:minCount 1 ;
    sh:message "A manager must have at least one report" ;
  ] .
`;

const SPARQL_TARGET_DATA = `@prefix ex: <http://example.org/> .

ex:Bob ex:role "manager" .
ex:Carol ex:role "manager" ;
  ex:reports ex:Dan .
`;

// sh:SPARQLRule: verified against pyshacl 0.40.1 directly (see plan Slice 3)
// that a CONSTRUCT-based rule materializes triples which a plain shape then
// reports on. sh:construct works reliably here; an equivalent sh:SPARQLRule
// using the SHACL-AF triple-pattern rule vocabulary was not needed.
const SPARQL_RULE_SHAPES = `@prefix ex: <http://example.org/> .
@prefix sh: <http://www.w3.org/ns/shacl#> .

# shacler executes rules before validation only when the shapes graph asks for
# it, as here. pySHACL (advanced mode) always runs them and ignores this triple.
ex: a sh:ShapesGraph ;
  sh:entailment sh:RulesEntailment .

ex:InferAdultShape
  a sh:NodeShape ;
  sh:targetClass ex:Person ;
  sh:rule [
    a sh:SPARQLRule ;
    sh:construct """
      CONSTRUCT { $this <http://example.org/isAdult> true . }
      WHERE {
        $this <http://example.org/age> ?age .
        FILTER (?age >= 18)
      }
    """ ;
  ] ;
  sh:property [
    sh:path ex:isAdult ;
    sh:hasValue true ;
    sh:message "Person must be inferred as an adult" ;
  ] .
`;

const SPARQL_RULE_DATA = `@prefix ex: <http://example.org/> .

ex:Alice a ex:Person ;
  ex:age 30 .

ex:Kid a ex:Person ;
  ex:age 10 .
`;

// The reifier example from the SHACL 1.2 Core specification (sh:reifierShape and
// sh:reificationRequired), with Turtle 1.2 annotation blocks in the data.
const REIFIERS_SHAPES = `${PREFIXES}ex:PersonShape
    a sh:NodeShape ;
    sh:targetClass ex:Person ;
    sh:property ex:PersonShape-age .

ex:PersonShape-age
    a sh:PropertyShape ;
    sh:path ex:age ;
    sh:datatype xsd:integer ;
    sh:maxCount 1 ;
    sh:reifierShape ex:ProvenanceShape ;
    sh:reificationRequired true .

ex:ProvenanceShape
    a sh:NodeShape ;
    sh:property ex:ProvenanceShape-date ;
    sh:property ex:ProvenanceShape-author .

ex:ProvenanceShape-date
    a sh:PropertyShape ;
    sh:path ex:date ;
    sh:datatype xsd:date ;
    sh:minCount 1 ;
    sh:maxCount 1 .

ex:ProvenanceShape-author
    a sh:PropertyShape ;
    sh:path ex:author ;
    sh:nodeKind sh:IRI ;
    sh:minCount 1 ;
    sh:maxCount 1 .
`;

const REIFIERS_DATA = `${PREFIXES}# Turtle 1.2: the annotation block {| ... |} describes the reifier of the
# triple term (<ex:Alice ex:age 30>), which is what sh:reifierShape checks.
ex:Alice a ex:Person ;
    ex:age 30 {| ex:date "2026-03-01"^^xsd:date ; ex:author ex:Bob |} .

# The reifier has no ex:date.
ex:Bob a ex:Person ;
    ex:age 41 {| ex:author ex:Alice |} .

# The age is not reified at all.
ex:Carol a ex:Person ;
    ex:age 25 .
`;

// sh:minListLength, sh:uniqueMembers and sh:memberShape, the list constraints that
// are new in SHACL 1.2, each from its spec example.
const LISTS_SHAPES = `${PREFIXES}ex:PersonShape
    a sh:NodeShape ;
    sh:targetClass ex:Person ;
    sh:property ex:PersonShape-skills ;
    sh:property ex:PersonShape-preferences ;
    sh:property ex:PersonShape-speakers .

# Every value must be a non-empty SHACL list.
ex:PersonShape-skills
    a sh:PropertyShape ;
    sh:path ex:skills ;
    sh:minListLength 1 .

# The members of each list must be distinct.
ex:PersonShape-preferences
    a sh:PropertyShape ;
    sh:path ex:preferences ;
    sh:uniqueMembers true .

# All members of each list must be IRIs.
ex:PersonShape-speakers
    a sh:PropertyShape ;
    sh:path ex:speakerOrder ;
    sh:memberShape [ sh:nodeKind sh:IRI ] .
`;

const LISTS_DATA = `${PREFIXES}ex:Alice a ex:Person ;
    ex:skills ( "SHACL" "SPARQL" ) ;
    ex:preferences ( ex:Tea ex:Coffee ) ;
    ex:speakerOrder ( ex:Alice ex:Bob ) .

# An empty list, a repeated member and a literal member.
ex:Bob a ex:Person ;
    ex:skills () ;
    ex:preferences ( ex:Tea ex:Tea ) ;
    ex:speakerOrder ( ex:Alice "Carol" ) .
`;

// More constraints that are new in SHACL 1.2 Core: sh:singleLine, sh:rootClass,
// sh:subsetOf and sh:someValue.
const VALUES_SHAPES = `${PREFIXES}@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .

ex:ItemShape
    a sh:NodeShape ;
    sh:targetClass ex:Item ;
    sh:property ex:ItemShape-label ;
    sh:property ex:ItemShape-category ;
    sh:property ex:ItemShape-favoriteChild ;
    sh:property ex:ItemShape-tags .

# New in 1.2: sh:singleLine forbids line breaks in the values.
ex:ItemShape-label
    a sh:PropertyShape ;
    sh:path rdfs:label ;
    sh:singleLine true .

# sh:rootClass: the value must be ex:Animal or one of its subclasses.
ex:ItemShape-category
    a sh:PropertyShape ;
    sh:path ex:category ;
    sh:rootClass ex:Animal .

# sh:subsetOf: every favorite must also be reachable through ex:child.
ex:ItemShape-favoriteChild
    a sh:PropertyShape ;
    sh:path ex:favorite ;
    sh:subsetOf ex:child .

# sh:someValue: at least one tag must be a duck.
ex:ItemShape-tags
    a sh:PropertyShape ;
    sh:path ex:tag ;
    sh:someValue [ sh:class ex:Duck ] .
`;

const VALUES_DATA = `${PREFIXES}@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .

ex:Duck rdfs:subClassOf ex:Bird .
ex:Bird rdfs:subClassOf ex:Animal .

ex:Donald a ex:Duck .
ex:Tweety a ex:Bird .

ex:Good a ex:Item ;
    rdfs:label "One line" ;
    ex:category ex:Duck ;
    ex:child ex:Huey, ex:Dewey ;
    ex:favorite ex:Huey ;
    ex:tag ex:Tweety, ex:Donald .

ex:Bad a ex:Item ;
    rdfs:label "Two\\nlines" ;
    ex:category ex:Furniture ;
    ex:child ex:Huey ;
    ex:favorite ex:Louie ;
    ex:tag ex:Tweety .
`;

// The sh:targetWhere example from the SHACL 1.2 Core specification.
const WHERE_SHAPES = `${PREFIXES}# The targets are the nodes that conform to the sh:targetWhere shape: here,
# persons that have an age of at least 18.
ex:AdultPerson
    a sh:NodeShape ;
    sh:targetWhere [
        sh:class ex:Person ;
        sh:property [
            sh:path ex:age ;
            sh:minCount 1 ;
            sh:minInclusive 18 ;
        ] ;
    ] ;
    sh:property [
        sh:path ex:votedFor ;
        sh:class ex:Person ;
        sh:minCount 1 ;
        sh:maxCount 1 ;
    ] .
`;

const WHERE_DATA = `${PREFIXES}# Not targeted: no age.
ex:Alice a ex:Person .

# Targeted, and has voted.
ex:Bob a ex:Person ;
    ex:age 21 ;
    ex:votedFor ex:Alice .

# Targeted, but has not voted.
ex:Dora a ex:Person ;
    ex:age 34 .

# Not targeted: under 18.
ex:Eli a ex:Person ;
    ex:age 15 .
`;

// The sh:uniqueValuesFor example from the SHACL 1.2 Core specification.
const UNIQUE_SHAPES = `${PREFIXES}# The values of ex:id must be unique among all targets of this shape. The
# property shape below requires exactly one value.
ex:RecordShape
    a sh:NodeShape ;
    sh:targetClass ex:Record ;
    sh:uniqueValuesFor ex:id ;
    sh:property [
        sh:path ex:id ;
        sh:minCount 1 ;
        sh:maxCount 1 ;
    ] .
`;

const UNIQUE_DATA = `${PREFIXES}ex:r1 a ex:Record ; ex:id "A-100" .
ex:r2 a ex:Record ; ex:id "B-200" .
ex:r3 a ex:Record ; ex:id "A-100" .
ex:r4 a ex:Record .
`;

// Node expressions (SHACL 1.2 Node Expressions): derived values with sh:values,
// after the employee-count example of the specification.
const NX_VALUES_SHAPES = `${PREFIXES}@prefix shnex: <http://www.w3.org/ns/shacl-node-expr#> .
@prefix sparql: <http://www.w3.org/ns/sparql#> .

# sh:values computes the values of ex:employeeCount and ex:payroll: neither
# is in the data, a node expression derives them for every company.
ex:Company
    a sh:ShapeClass ;
    sh:property ex:Company-employeeCount ;
    sh:property ex:Company-payroll .

ex:Company-employeeCount
    a sh:PropertyShape ;
    sh:path ex:employeeCount ;
    sh:values [ shnex:count [ shnex:pathValues ex:employee ] ] ;
    sh:maxInclusive 3 ;
    sh:message "A company may have at most 3 employees." .

# The path ( ex:employee ex:salary ) walks from the company to the salaries.
# Path values form a set, so two equal salaries would be counted once.
ex:Company-payroll
    a sh:PropertyShape ;
    sh:path ex:payroll ;
    sh:values [ shnex:sum [ shnex:pathValues ( ex:employee ex:salary ) ] ] ;
    sh:maxInclusive 10000 ;
    sh:message "The payroll must not exceed 10000." .
`;

const NX_VALUES_DATA = `${PREFIXES}ex:Acme a ex:Company ;
    ex:employee ex:ann, ex:bob, ex:cat .

ex:Initech a ex:Company ;
    ex:employee ex:dan, ex:eve, ex:fay, ex:gus .

ex:ann ex:salary 3000 .
ex:bob ex:salary 3500 .
ex:cat ex:salary 2500 .
ex:dan ex:salary 4000 .
ex:eve ex:salary 3000 .
ex:fay ex:salary 2500 .
ex:gus ex:salary 3200 .
`;

// A node expression as sh:targetNode, from the shacler library example.
const NX_TARGETS_SHAPES = `${PREFIXES}@prefix shnex: <http://www.w3.org/ns/shacl-node-expr#> .
@prefix sparql: <http://www.w3.org/ns/sparql#> .

# The target nodes are computed: all members (shnex:instancesOf), filtered
# by a shape, so only members with something on loan are validated.
ex:BorrowerShape
    a sh:NodeShape ;
    sh:targetNode [
        shnex:nodes [ shnex:instancesOf ex:Member ] ;
        shnex:filterShape [
            sh:property [ sh:path ex:borrowed ; sh:minCount 1 ] ;
        ] ;
    ] ;
    sh:property ex:BorrowerShape-borrowed .

ex:BorrowerShape-borrowed
    a sh:PropertyShape ;
    sh:path ex:borrowed ;
    sh:maxCount 2 ;
    sh:message "A member may have at most 2 books on loan." .
`;

const NX_TARGETS_DATA = `${PREFIXES}ex:ada  a ex:Member ; ex:borrowed ex:dune, ex:emma, ex:it .   # three loans
ex:ben  a ex:Member ; ex:borrowed ex:dune .
ex:cleo a ex:Member .                                         # not a target
`;

// sh:expression with a function of one's own, from the shacler library example.
const NX_EXPR_SHAPES = `${PREFIXES}@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
@prefix shnex: <http://www.w3.org/ns/shacl-node-expr#> .
@prefix sparql: <http://www.w3.org/ns/sparql#> .

# sh:expression: the node expression is evaluated for each value node, which
# it reads as shnex:var "value". It must produce true. Here a borrowed book's
# minimum age must not exceed the age of the member (the focus node).
ex:BorrowerShape
    a sh:NodeShape ;
    sh:targetClass ex:Member ;
    sh:property ex:BorrowerShape-borrowed .

ex:BorrowerShape-borrowed
    a sh:PropertyShape ;
    sh:path ex:borrowed ;
    sh:expression [
        sparql:less-than-or-equal (
            [ ex:minimumAgeOf ( [ shnex:var "value" ] ) ]
            [ shnex:pathValues ex:age ]
        )
    ] ;
    sh:message "The book is not suitable for the member's age." .

# A function of our own. ex:minimumAgeOf ( book ) is the book's ex:minimumAge,
# or 0 if it has none. A list parameter function reads its arguments with
# shnex:arg.
ex:minimumAgeOf
    a sh:ListParameterExpressionFunction ;
    rdfs:subClassOf sh:ListParameterExpression ;
    sh:bodyExpression [
        sparql:coalesce (
            [ shnex:pathValues ex:minimumAge ; shnex:focusNode [ shnex:arg 0 ] ]
            0
        )
    ] .
`;

const NX_EXPR_DATA = `${PREFIXES}ex:dune a ex:Book ; ex:minimumAge 12 .
ex:emma a ex:Book .
ex:it   a ex:Book ; ex:minimumAge 16 .

ex:ada a ex:Member ; ex:age 36 ; ex:borrowed ex:dune, ex:emma, ex:it .
ex:ben a ex:Member ; ex:age 11 ; ex:borrowed ex:dune, ex:emma .
`;

// sh:nodeByExpression, from the shacler library example.
const NX_SHAPE_SHAPES = `${PREFIXES}@prefix shnex: <http://www.w3.org/ns/shacl-node-expr#> .
@prefix sparql: <http://www.w3.org/ns/sparql#> .

# sh:nodeByExpression is like sh:node, but the shape is computed: each book
# must conform to the shape that its section names via ex:shape.
ex:BookShape
    a sh:NodeShape ;
    sh:targetClass ex:Book ;
    sh:nodeByExpression [ shnex:pathValues ( ex:section ex:shape ) ] .

ex:FictionShape
    a sh:NodeShape ;
    sh:property [ sh:path ex:author ; sh:minCount 1 ] .

ex:ReferenceShape
    a sh:NodeShape ;
    sh:property [ sh:path ex:edition ; sh:minCount 1 ; sh:datatype xsd:integer ] .
`;

const NX_SHAPE_DATA = `${PREFIXES}ex:Fiction   ex:shape ex:FictionShape .
ex:Reference ex:shape ex:ReferenceShape .

ex:dune  a ex:Book ; ex:section ex:Fiction ; ex:author "Frank Herbert" .
ex:emma  a ex:Book ; ex:section ex:Fiction .
ex:atlas a ex:Book ; ex:section ex:Reference ; ex:edition 3 .
ex:index a ex:Book ; ex:section ex:Reference ; ex:edition "second" .
`;

// Inference rules (SHACL 1.2 Inference Rules): a sh:TripleRule and a
// sh:SPARQLRule, executed before validation because of sh:entailment. Based on
// the shacler family example.
const RULES_SHAPES = `${PREFIXES}@prefix shnex: <http://www.w3.org/ns/shacl-node-expr#> .
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .

# Rules only run when the shapes graph asks for it. Without this, shacler
# validates the data as it is (pySHACL always runs the rules).
ex: a sh:ShapesGraph ;
    sh:entailment sh:RulesEntailment ;
    sh:declare [ sh:prefix "ex" ; sh:namespace "http://example.org/ns#" ] .

ex:PersonShape
    a sh:NodeShape ;
    sh:targetClass ex:Person ;
    sh:rule ex:ChildCountRule, ex:GrandchildRule ;
    # ex:childCount and ex:grandchild are not in the data: rules infer them.
    sh:property [
        sh:path ex:childCount ;
        sh:maxInclusive 2 ;
        sh:message "A person has at most two children." ;
    ] .

# A triple rule: the subject is the focus node (the default), the objects are
# the nodes of a node expression, here the number of ex:child values.
ex:ChildCountRule
    a sh:TripleRule ;
    sh:predicate ex:childCount ;
    sh:object [ shnex:count [ shnex:pathValues ex:child ] ] .

# A SPARQL rule: the query runs once per person, as $this, but only for the
# persons that conform to the sh:condition shape.
ex:GrandchildRule
    a sh:SPARQLRule ;
    sh:condition [ sh:property [ sh:path ex:child ; sh:minCount 1 ] ] ;
    sh:construct """
        CONSTRUCT { $this ex:grandchild ?grandchild }
        WHERE { $this ex:child/ex:child ?grandchild }
        """ .
`;

const RULES_DATA = `${PREFIXES}ex:ann a ex:Person ; ex:child ex:bob, ex:cat, ex:dan .
ex:bob a ex:Person ; ex:child ex:eve .
ex:cat a ex:Person .
ex:dan a ex:Person .
ex:eve a ex:Person .
`;

// A sh:SPARQLRuleTemplate, after the symmetric-property example of the
// SHACL 1.2 Inference Rules specification.
const TEMPLATE_SHAPES = `${PREFIXES}@prefix shnex: <http://www.w3.org/ns/shacl-node-expr#> .
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .

ex: a sh:ShapesGraph ;
    sh:entailment sh:RulesEntailment .

# A rule type of our own: a CONSTRUCT query with a parameter. In the query,
# $property is pre-bound to the value that a rule gives ex:property.
ex:SymmetricPropertyRule
    a sh:SPARQLRuleTemplate ;
    rdfs:subClassOf sh:Rule ;
    rdfs:label "Symmetric property rule template" ;
    sh:parameter [
        a sh:Parameter ;
        sh:path ex:property ;
        sh:name "property" ;
        sh:description "The property that shall be treated as symmetric." ;
        sh:nodeKind sh:IRI ;
    ] ;
    sh:construct """
        CONSTRUCT { ?o $property ?s }
        WHERE { ?s $property ?o }
        """ .

# Two rules of that type. They are linked to no shape, so they are global
# rules: the query runs once, without $this.
ex:MarriedToRule
    a ex:SymmetricPropertyRule ;
    ex:property ex:marriedTo .

ex:KnowsRule
    a ex:SymmetricPropertyRule ;
    ex:property ex:knows .

# Only the inferred triples can make this fail: no one is married to two
# people in the data as given.
ex:PersonShape
    a sh:NodeShape ;
    sh:targetClass ex:Person ;
    sh:property [
        sh:path ex:marriedTo ;
        sh:maxCount 1 ;
        sh:message "A person is married to at most one person." ;
    ] .
`;

const TEMPLATE_DATA = `${PREFIXES}ex:John a ex:Person ; ex:marriedTo ex:Mary .
ex:Mary a ex:Person .
ex:Zoe a ex:Person ; ex:marriedTo ex:John .
ex:Ann a ex:Person ; ex:knows ex:Ben .
ex:Ben a ex:Person .
`;

// A SPARQL-based constraint with an aggregate sub-select and a message template,
// after the shacler orders example.
const ORDERS_SHAPES = `${PREFIXES}@prefix owl: <http://www.w3.org/2002/07/owl#> .
# The prefixes for the query below. A query without sh:prefixes gets the ones
# declared at an ontology like this one.
ex: a owl:Ontology ;
    sh:declare [ sh:prefix "ex" ; sh:namespace "http://example.org/ns#"^^xsd:anyURI ] .

# Each solution of the query is a validation result. $this is the focus node;
# ?value and ?path, if selected, go into the result, and the message template
# can refer to any selected variable.
ex:OrderShape
    a sh:NodeShape ;
    sh:targetClass ex:Order ;
    sh:sparql ex:TotalMatchesLines .

ex:TotalMatchesLines
    sh:message "The total is {?value}, but the lines add up to {?sum}." ;
    sh:select """
        SELECT $this (ex:total AS ?path) ?value ?sum
        WHERE {
            $this ex:total ?value .
            { SELECT $this (SUM(?amount) AS ?sum)
              WHERE { $this ex:line/ex:amount ?amount }
              GROUP BY $this }
            FILTER (?value != ?sum)
        }""" .
`;

const ORDERS_DATA = `${PREFIXES}ex:order1 a ex:Order ;
    ex:total 30 ;
    ex:line [ ex:amount 10 ] , [ ex:amount 20 ] .

ex:order2 a ex:Order ;
    ex:total 50 ;
    ex:line [ ex:amount 10 ] , [ ex:amount 25 ] .
`;

// A SPARQL-RL rule set (not shapes) in the shapes pane, evaluated with the
// shacler Rules entry point. Based on the shacler exposure example.
const EXPOSURE_RULES = `# SPARQL-RL: which components are exposed to a vulnerability through what
# they depend on, and what follows from that. Rules are evaluated in strata:
# the negation, counting and blank-node rules at the bottom wait until the
# rules above them are complete.

PREFIX :    <http://example.com/>
PREFIX rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>

# A component is exposed to its own vulnerabilities, and to those of
# everything it depends on, however long the chain.
RULE { ?x :exposedTo ?v } WHERE { ?x :hasVulnerability ?v }
RULE { ?x :exposedTo ?v } WHERE { ?x :dependsOn ?y . ?y :exposedTo ?v }

RULE { ?x :status :criticallyExposed }
WHERE { ?x :exposedTo ?v . ?v :severity ?s . FILTER(?s >= 9.0) }

# One tests that a status is absent, one counts, one creates a blank node per
# component.
RULE { ?x :status :safeToDeploy }
WHERE { ?x rdf:type :Component . NOT { ?x :status :criticallyExposed } }

RULE { ?x :vulnerabilityCount ?n }
WHERE { ?x rdf:type :Component . GROUP BY ?x { ?x :exposedTo ?v } [ ?n := COUNT(*) ] }

RULE { [] rdf:type :Notification ; :concerns ?x }
WHERE { ?x :status :criticallyExposed }
`;

const EXPOSURE_DATA = `# Components and what they depend on, as data for the rules.

@prefix :    <http://example.com/> .
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#> .

:frontend rdf:type :Component ; :dependsOn :app .
:app      rdf:type :Component ; :dependsOn :db , :logger .
:db       rdf:type :Component ; :hasVulnerability :vuln1 , :vuln2 .
:logger   rdf:type :Component .

:vuln1 :severity 9.1 .
:vuln2 :severity 4.3 .
`;

function withOptions(overrides: Partial<Options>): Options {
  return Object.assign(Object.create(null), DEFAULT_OPTIONS, overrides);
}

const PYSHACL_AND_SHACLER: Engine[] = ['pyshacl', 'shacler'];
const PYSHACL_ONLY: Engine[] = ['pyshacl'];
const SHACLER_ONLY: Engine[] = ['shacler'];

// options.engine is always the first of the example's engines; `overrides`
// change only the options that matter for the example.
function example(
  name: string,
  group: string,
  engines: Engine[],
  description: string,
  shapes: string,
  data: string,
  overrides: Partial<Options> = {},
  shapesFormat: ShapesFormat = 'turtle',
): Example {
  return {
    name,
    group,
    engines,
    description,
    shapes,
    shapesFormat,
    data,
    dataFormat: 'turtle',
    options: withOptions({ ...overrides, engine: engines[0] }),
  };
}

export const EXAMPLES: Example[] = [
  example(
    'W3C core example',
    'Getting started',
    PYSHACL_AND_SHACLER,
    'The introductory example from the SHACL spec: a person shape combining datatype, pattern, cardinality, class and closedness. Alice, Bob and Calvin all have problems, four violations in total.',
    W3C_CORE_SHAPES,
    W3C_CORE_DATA,
    { advanced: false },
  ),
  example(
    'sh:class',
    'Core constraints',
    PYSHACL_AND_SHACLER,
    "Values of ex:address must be instances of ex:PostalAddress. Carol's address has no rdf:type, so it violates. From the spec's value type section.",
    CLASS_SHAPES,
    CLASS_DATA,
  ),
  example(
    'sh:datatype',
    'Core constraints',
    PYSHACL_AND_SHACLER,
    'Ages must be xsd:integer literals. Bob has a plain string and Carol an xsd:int, which is a different datatype. Try changing xsd:int to xsd:integer.',
    DATATYPE_SHAPES,
    DATATYPE_DATA,
  ),
  example(
    'sh:nodeKind',
    'Core constraints',
    PYSHACL_AND_SHACLER,
    'Everything someone knows must be an IRI. Alice knows the literal "Bob", so it violates. sh:targetObjectsOf targets the objects of ex:knows triples.',
    NODEKIND_SHAPES,
    NODEKIND_DATA,
  ),
  example(
    'Cardinality',
    'Core constraints',
    PYSHACL_AND_SHACLER,
    'sh:minCount requires a name for Alice and Bob; Bob only has ex:givenName. sh:maxCount 1 on birth dates is satisfied. Add a second birthDate to Bob to break it.',
    CARDINALITY_SHAPES,
    CARDINALITY_DATA,
  ),
  example(
    'Value ranges',
    'Core constraints',
    PYSHACL_AND_SHACLER,
    'Ages must be between 0 and 150 inclusive. Alice is 220 and Ted has a string age that cannot be compared, so both violate.',
    RANGE_SHAPES,
    RANGE_DATA,
  ),
  example(
    'String length and sh:pattern',
    'Core constraints',
    PYSHACL_AND_SHACLER,
    "Passwords must be 8 to 10 characters (Alice's is too long) and bCodes must start with B, case-insensitively via sh:flags (Carol's starts with C).",
    STRING_SHAPES,
    STRING_DATA,
  ),
  example(
    'Language tags',
    'Core constraints',
    PYSHACL_AND_SHACLER,
    'sh:languageIn restricts labels to English and Maori: all three of ex:Berg\'s labels violate. sh:uniqueLang forbids two labels in the same language: Bob has two @en labels.',
    LANGUAGE_SHAPES,
    LANGUAGE_DATA,
  ),
  example(
    'Property pairs',
    'Core constraints',
    PYSHACL_AND_SHACLER,
    'sh:equals demands firstName and givenName agree (Bob conforms). sh:disjoint forbids sharing values between prefLabel and altLabel, which Germany violates.',
    PAIRS_SHAPES,
    PAIRS_DATA,
  ),
  example(
    'Logical operators',
    'Core constraints',
    PYSHACL_AND_SHACLER,
    'sh:not, sh:and, sh:or and sh:xone from the spec. InvalidInstance1 fails the negation, InvalidInstance fails the conjunction, and Dory has both fullName and first/last name, failing exactly-one.',
    LOGICAL_SHAPES,
    LOGICAL_DATA,
  ),
  example(
    'sh:node',
    'Core constraints',
    PYSHACL_AND_SHACLER,
    "Person addresses must conform to a reusable address shape. Reto's postal code is a number instead of a string, so his address fails the referenced shape.",
    NODE_SHAPES,
    NODE_DATA,
  ),
  example(
    'Qualified cardinality',
    'Core constraints',
    PYSHACL_AND_SHACLER,
    'Exactly two parents, at least one of whom is female. The data conforms. Change ex:Jane\'s gender to ex:male and the qualified minimum fails.',
    QUALIFIED_SHAPES,
    QUALIFIED_DATA,
  ),
  example(
    'Closed shapes',
    'Core constraints',
    PYSHACL_AND_SHACLER,
    'sh:closed only allows the declared properties (plus rdf:type). Bob carries an undeclared ex:middleInitial, which violates.',
    CLOSED_SHAPES,
    CLOSED_DATA,
  ),
  example(
    'sh:hasValue and sh:in',
    'Core constraints',
    PYSHACL_AND_SHACLER,
    "Alice must be a Stanford alum (she is, among others) and the pony must be pink or purple (it is pink). Conforms as given: change ex:Pink to ex:Green in the data to break sh:in, or remove Alice's Stanford triple to break sh:hasValue.",
    HASVALUE_IN_SHAPES,
    HASVALUE_IN_DATA,
  ),
  example(
    'Severities',
    'Core constraints',
    PYSHACL_AND_SHACLER,
    'The same value triggers a Warning (wrong datatype, sh:severity sh:Warning) and a Violation (too long). With allow_warnings on, warnings alone would not break conformance; delete the maxLength shape and toggle it to see the report flip.',
    SEVERITY_SHAPES,
    SEVERITY_DATA,
  ),
  example(
    'Property paths',
    'Core constraints',
    PYSHACL_AND_SHACLER,
    'An inverse path counts children: [ sh:inversePath ex:parent ] follows ex:parent triples backwards. Alice has two children, Bob has none and violates minCount.',
    PATHS_SHAPES,
    PATHS_DATA,
  ),
  example(
    'sh:sparql constraint',
    'SPARQL-based',
    PYSHACL_AND_SHACLER,
    'The spec\'s SPARQL constraint example: labels must be German-language literals, checked by a SELECT query with declared prefixes. "Spain"@en violates.',
    SPARQL_CONSTRAINT_SHAPES,
    SPARQL_CONSTRAINT_DATA,
    { advanced: true },
  ),
  example(
    'SPARQL constraint component',
    'SPARQL-based',
    PYSHACL_AND_SHACLER,
    'A reusable constraint component with parameters and an ASK validator, re-implementing sh:pattern. ex:BadRecord\'s code fails the case-insensitive pattern.',
    SPARQL_COMPONENT_SHAPES,
    SPARQL_COMPONENT_DATA,
    { advanced: true },
  ),
  example(
    'sh:sparql with aggregation',
    'SPARQL-based',
    SHACLER_ONLY,
    'A SPARQL constraint whose query sums the order lines with a sub-select and compares the sum with the stated total. The message template fills in {?value} and {?sum} from the solution. order2 says 50 but its lines add up to 35.',
    ORDERS_SHAPES,
    ORDERS_DATA,
  ),
  example(
    'sh:TripleRule',
    'SPARQL-based',
    PYSHACL_ONLY,
    'The SHACL-AF triple rule: rectangles whose width equals their height are inferred to be squares. Check the Inferred triples tab: only ex:ExampleRectangle becomes a square.',
    TRIPLE_RULE_SHAPES,
    TRIPLE_RULE_DATA,
    { advanced: true },
  ),
  example(
    'sh:SPARQLFunction',
    'SPARQL-based',
    PYSHACL_ONLY,
    'The SHACL-AF ex:multiply function, declared in SPARQL and called from a rule that computes rectangle areas. The Inferred triples tab shows ex:area 20.',
    SPARQL_FUNCTION_SHAPES,
    SPARQL_FUNCTION_DATA,
    { advanced: true },
  ),
  example(
    'SPARQL-based target',
    'SPARQL-based',
    PYSHACL_ONLY,
    'The target set itself comes from a SPARQL query: every node with role "manager". Bob manages nobody and violates. Requires the advanced setting.',
    SPARQL_TARGET_SHAPES,
    SPARQL_TARGET_DATA,
    { advanced: true },
  ),
  example(
    'sh:SPARQLRule',
    'SPARQL-based',
    PYSHACL_AND_SHACLER,
    'A CONSTRUCT rule infers ex:isAdult for people 18 or older, then a plain constraint checks it. See the Inferred triples tab for what the rule derived. Kid is 10 and violates.',
    SPARQL_RULE_SHAPES,
    SPARQL_RULE_DATA,
    { advanced: true },
  ),
  example(
    'Reifiers',
    'SHACL 1.2 Core',
    SHACLER_ONLY,
    "In Turtle 1.2 an annotation block {| ... |} describes the reifier of a triple. sh:reifierShape makes every reifier of an ex:age statement conform to ex:ProvenanceShape, and sh:reificationRequired demands that one exists. Bob's reifier has no date and Carol's age is not reified at all.",
    REIFIERS_SHAPES,
    REIFIERS_DATA,
  ),
  example(
    'List constraints',
    'SHACL 1.2 Core',
    SHACLER_ONLY,
    "Three constraints on SHACL lists: sh:minListLength (at least one skill), sh:uniqueMembers (no repeated preference) and sh:memberShape (every speaker is an IRI). Alice's lists are fine; Bob's are empty, repetitive and contain a literal.",
    LISTS_SHAPES,
    LISTS_DATA,
  ),
  example(
    'Value conditions',
    'SHACL 1.2 Core',
    SHACLER_ONLY,
    'Four more SHACL 1.2 constraints on a property shape: sh:singleLine (no line breaks), sh:rootClass (a subclass of ex:Animal), sh:subsetOf (a favorite must also be a child) and sh:someValue (at least one tag is a duck). ex:Bad breaks all four.',
    VALUES_SHAPES,
    VALUES_DATA,
  ),
  example(
    'sh:targetWhere',
    'SHACL 1.2 Core',
    SHACLER_ONLY,
    'A shape that targets whatever conforms to another shape: persons with an age of at least 18. Dora is targeted and has not voted; Alice (no age) and Eli (15) are not targeted, so only Dora violates.',
    WHERE_SHAPES,
    WHERE_DATA,
  ),
  example(
    'sh:uniqueValuesFor',
    'SHACL 1.2 Core',
    SHACLER_ONLY,
    'The ex:id of a record must differ from the ex:id of every other target of the shape. r1 and r3 share "A-100", and r4 has no id at all (caught by the ordinary sh:minCount).',
    UNIQUE_SHAPES,
    UNIQUE_DATA,
  ),
  example(
    'sh:values',
    'Node expressions',
    SHACLER_ONLY,
    'ex:employeeCount and ex:payroll are not in the data: node expressions compute them for each company (a count and a sum over a path), and ordinary constraints then check the computed values. Initech has 4 employees and a payroll of 12700.',
    NX_VALUES_SHAPES,
    NX_VALUES_DATA,
  ),
  example(
    'Computed targets',
    'Node expressions',
    SHACLER_ONLY,
    'The target nodes of the shape are computed by a node expression: all ex:Member instances, filtered by a shape, so only members with a loan are validated. Ada has three books on loan, one too many; Cleo is not a target.',
    NX_TARGETS_SHAPES,
    NX_TARGETS_DATA,
  ),
  example(
    'sh:expression',
    'Node expressions',
    SHACLER_ONLY,
    'A constraint written as a node expression that must produce true for each value node, with a function of our own, ex:minimumAgeOf, declared as a list parameter expression function. Ben is 11, and Dune is for readers from 12.',
    NX_EXPR_SHAPES,
    NX_EXPR_DATA,
  ),
  example(
    'sh:nodeByExpression',
    'Node expressions',
    SHACLER_ONLY,
    'Like sh:node, but the shape is computed from the data: each book must conform to the shape that its section names with ex:shape. Emma has no author, and the index has a non-integer edition.',
    NX_SHAPE_SHAPES,
    NX_SHAPE_DATA,
  ),
  example(
    'Triple and SPARQL rules',
    'Inference rules',
    SHACLER_ONLY,
    'A sh:TripleRule computes ex:childCount with a node expression, and a sh:SPARQLRule with a condition infers ex:grandchild. sh:entailment sh:RulesEntailment makes shacler run them before validation, so a constraint can check the inferred count. See the Inferred triples tab. Ann has three children.',
    RULES_SHAPES,
    RULES_DATA,
  ),
  example(
    'sh:SPARQLRuleTemplate',
    'Inference rules',
    SHACLER_ONLY,
    'A rule type of our own: a CONSTRUCT query with a parameter, instantiated by two global rules that make ex:marriedTo and ex:knows symmetric. The inferred ex:marriedTo triples give John two spouses, which the constraint rejects. See the Inferred triples tab.',
    TEMPLATE_SHAPES,
    TEMPLATE_DATA,
  ),
  example(
    'Vulnerability exposure',
    'SPARQL-RL',
    SHACLER_ONLY,
    'A SPARQL-RL rule set in the shapes pane (there are no shapes: the result is the inferred triples). Exposure spreads along ex:dependsOn through recursive rules; the later rules use negation, counting and blank nodes, so they run after the rules they depend on. The inferred triples are the result.',
    EXPOSURE_RULES,
    EXPOSURE_DATA,
    {},
    'sparql-rl',
  ),
];
