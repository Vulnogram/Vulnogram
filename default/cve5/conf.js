var conf = require('../../config/conf');
var express = require('express')
var router = express.Router();
const csurf = require('csurf');
var csrfProtection = csurf();
var package = require('../../package.json');
var cve5 = require('./cve5.schema.json');
module.exports = {
    conf: {
        title: 'CVE: Common Vulnerabilities and Exposures',
        name: 'CVE',
        uri: '/cve5/',
        class: 'vgi-cvev',
        disableDrafts: false,
        order: 0.12, //Where to place the section on heading?
        shortcuts: [
            {
                label: 'My CVEs',
                href: function (g) {
                    return ('/cve5/?state=draft,pending&owner=' + g.user.username);
                },
                class: 'vgi-folder'
            },
           /* {
                label: 'Preview',
                href: '/review/drafts',
                class: 'vgi-eye',
                target: '_blank'
            },
            {
                label: 'Slides',
                href: '/review/slides',
                class: 'vgi-show',
                target: '_blank'
            }*/
        ]
    },
    icons: {
        'Platforms': 'stack',
        'References': 'ext',
        'Versions': 'versions',
        'Timeline': 'time',
        'Solution': 'safe',
        'ID': 'tag',
        'Tags': 'tag',
        'Advisory-ID':'tag',
        'ASSIGNER':'user',
        'ASSIGNER_SHORT_NAME':'user',
        'DATE_PUBLIC':'cal',
        'TITLE':'title',
        //'Assigner': 'user',
        'Published':'cal',
        'product_name':'package',
        'Found during': 'info',
        'CNA_private': 'lock',
        'TYPE': 'bucket',
        'unsure':'what',
        'no-vuln':'safe',
        'advisory':'alert',
        'no-advisory':'no',
        'doc':'text',
        'misc':'misc',
        'duplicate':'ext',
        'CVE_data_meta': 'info',
        'STATE': 'knob',
        'draft': 'text',
        'pending': 'wait',
        'done': 'closed',
        'vectorString': 'title',
        'baseScore':'dial',
        'baseSeverity':'knob',
        'scenario':'text',
        'source': 'info',
        'descriptions': 'text',
        'affected':'impact',
        'Vendors':'factory',
        'references':'ext',
        'impacts': 'impact',
        'metrics':'dial',
        'Configuration':'cog',
        'Defect': 'bug',
        'INTERNAL':'hardhat',
        'EXTERNAL': 'hat',
        'USER':'cap',
        'UNKNOWN':'what'

    },
    /*
    Configure important query and aggregation parameters for index page

    This JSON is used to build querymen schema and a Mongo facet query
    used mainly for index page which also lets query/filter the list of items. 

    The key ID is important. It tells where to find the unique identifer for the document.

    path: the path of an element in JSON document body
    regex: for user input for validation
    tabs: if true, show a top level tabs with aggregated counts of documents
    chart: if true, shows a small histogram/bar chart of aggregation
    hideColumn: if true, hides the column from the listing table
    sort: defult sort order for mongo queries
    pipeline: addtional mongo pipeline operations (useful for unwinding arrays)

    */
    facet: {
        ID: {
            path: 'body.cveMetadata.cveId',
            regex: 'CVE-[a-zA-Z0-9\._-]+',
            showDistinct: true
        },
        title: {
            path: 'body.containers.cna.title',
            href: '/cve5/',
            xref: {
                href: 'ID'
            }
        },        
        state: {
            path: 'body.CNA_private.state',
            tabs: true,
            chart: true,
            bulk: true,
        },
        type: {
            path: 'body.CNA_private.type',
            tabs: true,
            chart: true,
            bulk: true
        },
        cvss: {
            path: 'body.containers.cna.metrics.cvssV4_0.baseScore',
        },
        severity: {
            path: 'body.containers.cna.metrics.cvssV4_0.baseSeverity',
            chart: true,
            hideColumn: true
        },
        discovery: {
            path: 'body.containers.cna.source.discovery',
            chart: true,
            bulk: true
        },
        defect: {
            path: 'body.containers.cna.source.defect',
            href: conf.defectURL,
            showDistinct: true
        },
        /*        Advisory: {
                    path: 'body.containers.cna.source.advisory'
                },*/
        publicOn: {
            path: 'body.containers.cna.datePublic',
            bulk: true
        },
        updated: {
            path: 'updatedAt'
        },
        product: {
            path: 'body.containers.cna.affected.product',
            chart: true,
            pipeline: [
                {
                    $unwind: "$body.containers.cna.affected"
                },
                {
                    $sortByCount: "$body.containers.cna.affected.product"
                }
            ]
        },
        ym: {
            path: 'body.CNA_private.publish.ym',
            chart: true,
            hideColumn: true,
            sort: -1,
            icon: 'vgi-cal'
        },
        owner: {
            path: 'body.CNA_private.owner',
            chart: true,
            bulk: true
        }
    },
    schema: cve5,
    validators: [
        function (schema, value, path) {
            const semverPattern = /^((0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*))*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?)|0|\*$/;
            var errors = [];
            var getDescriptionEditorPath = function (currentPath, currentValue) {
                if (currentValue && Array.isArray(currentValue.supportingMedia) && currentValue.supportingMedia.length > 0) {
                    return currentPath + '.supportingMedia.0.value';
                }
                return currentPath + '.value';
            };
            var getDescriptionListEditorPath = function (currentPath, currentValue, index) {
                if (!Array.isArray(currentValue) || !currentValue[index]) {
                    return currentPath;
                }
                return getDescriptionEditorPath(currentPath + '.' + index, currentValue[index]);
            };
            if (schema.id == "desc") {
                if(!value.value || (value.value == "")) {
                    value = {}
                } else if(value.value.match(/^\s+$/) || value.value.length < 10) {
                    errors.push({
                        path: getDescriptionEditorPath(path, value),
                        property: 'format',
                        message: 'Valid description required'
                    });
                }
            }
            if(schema.id == "pE") {
                var notMissing = function(a){return (a != undefined && a != 'n/a')};
                var missing = function(a){return (a == undefined || a == 'n/a')};
                if ((notMissing(value.vendor) && notMissing(value.product)) || (notMissing(value.collectionURL) && notMissing(value.packageName))) {
                    // it is valid 
                } else {
                    if (missing(value.vendor) && notMissing(value.product)) {
                        errors.push({
                            path: path+'.vendor',
                            property: 'format',
                            message: 'Enter vendor name'
                        });
                    } else if (missing(value.product) && notMissing(value.vendor)) {
                        errors.push({
                            path: path+'.product',
                            property: 'format',
                            message: 'Enter product name'
                        });
                    } else if (missing(value.collectionURL) && notMissing(value.packageName)) {
                        errors.push({
                            path: path+'.collectionURL',
                            property: 'format',
                            message: 'Enter a URL for the package collection'
                        });
                    } else if (missing(value.packageName) && notMissing(value.collectionURL)) {
                        errors.push({
                            path: path+'.packageName',
                            property: 'format',
                            message: 'Enter package name'
                        });
                    } else {
                        errors.push({
                            path: path,
                            property: 'format',
                            message: 'Enter a vendor and product OR a package and a collection'
                        });
                    }
                }
                /* 
                p v c pkg
                0 0 0 0 = vendor or pkg needed
                0 0 0 1 = c needed
                0 0 1 0 = pkg needed
                0 0 1 1 = ok
                0 1 0 0 = prod needed
                0 1 0 1 = p or c needed
                0 1 1 0 = product or pkg needed
                0 1 1 1 = ok
                1 0 0 0 = vendor needed
                1 0 0 1 = vendor or collection url needed
                1 0 1 0 = v or pkg needed
                1 0 1 1 = ok
                1 1 0 0 = ok
                1 1 0 1 = ok
                1 1 1 0 = ok
                1 1 1 1 = ok
                */
                if (Array.isArray(value.versions) && value.versions.length > 1) {
                    var parseVersion = function (v) {
                        if (typeof v !== 'string') return null;
                        var m = v.trim().match(/^(\d+)\.(\d+)\.(\d+)$/);
                        return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
                    };
                    var compareVersion = function (a, b) {
                        for (var k = 0; k < 3; k++) {
                            if (a[k] !== b[k]) return a[k] - b[k];
                        }
                        return 0;
                    };
                    var getRange = function (entry) {
                        if (!entry || entry.versionType !== 'semver') return null;
                        var start = (entry.version === '0' || entry.version === '*') ? [0, 0, 0] : parseVersion(entry.version);
                        if (!start) return null;
                        var end = null;
                        var inclusive = true;
                        if (entry.lessThan !== undefined && entry.lessThan !== '') {
                            end = parseVersion(entry.lessThan);
                            inclusive = false;
                        } else if (entry.lessThanOrEqual !== undefined && entry.lessThanOrEqual !== '') {
                            end = parseVersion(entry.lessThanOrEqual);
                        } else {
                            end = start;
                        }
                        if (!end) return null;
                        return { start: start, end: end, inclusive: inclusive };
                    };
                    var overlaps = function (a, b) {
                        var aBeforeBEnd = compareVersion(a.start, b.end) < 0 || (b.inclusive && compareVersion(a.start, b.end) === 0);
                        var bBeforeAEnd = compareVersion(b.start, a.end) < 0 || (a.inclusive && compareVersion(b.start, a.end) === 0);
                        return aBeforeBEnd && bBeforeAEnd;
                    };
                    var ranges = [];
                    for (var vi = 0; vi < value.versions.length; vi++) {
                        var range = getRange(value.versions[vi]);
                        if (range) ranges.push({ index: vi, range: range });
                    }
                    for (var ri = 0; ri < ranges.length; ri++) {
                        for (var rj = ri + 1; rj < ranges.length; rj++) {
                            if (overlaps(ranges[ri].range, ranges[rj].range)) {
                                errors.push({
                                    path: path + '.versions.' + ranges[rj].index + '.version',
                                    property: 'format',
                                    message: 'This range overlaps with the entry that starts at ' + value.versions[ranges[ri].index].version
                                });
                                break;
                            }
                        }
                    }
                }
            }
            if(schema.id == "vE") {
                if(value.lessThan != undefined && value.lessThanOrEqual != undefined) {
                    /*errors.push({
                        path: path+'.lessThan',
                        property: 'format',
                        message: 'Enter either lessThan or lessThanOrEqual, but not both'
                    });*/
                    errors.push({
                        path: path+'.lessThanOrEqual',
                        property: 'format',
                        message: 'Enter either < v or <= v, but not both'
                    });
                }
                if(value.version != undefined && (value.version == value.lessThan)) {
                    errors.push({
                        path: path+'.lessThan',
                        property: 'format',
                        message: 'End is same as the start'
                    });
                }
                if(value.version != undefined && (value.version == value.lessThanOrEqual)) {
                    errors.push({
                        path: path+'.lessThanOrEqual',
                        property: 'format',
                        message: 'End is same as the start'
                    });
                }
                if((value.lessThan != undefined || value.lessThanOrEqual != undefined) && value.versionType == undefined) {
                    errors.push({
                        path: path+'.versionType',
                        property: 'format',
                        message: 'Version type is required for ranges'
                    });
                }
                if(value.version != undefined && (value.version == value.lessThan)) {
                    errors.push({
                        path: path+'.lessThan',
                        property: 'format',
                        message: 'Version can\'t be same as lessThan'
                    });
                }
                if(value.lessThan == undefined && value.lessThanOrEqual == undefined && value.version != undefined && value.changes != undefined) {
                    errors.push({
                        path: path+'.changes',
                        property: 'format',
                        message: 'Changes are used only for ranges. Clear this or define a range'
                    });
                }
                if(value.versionType === 'semver') {
                    if(value.version != undefined && !semverPattern.test(value.version) && value.version != '0') {
                        errors.push({
                            path: path+'.version',
                            property: 'format',
                            message: 'Enter a valid semver version'
                        });
                    }
                    if(value.lessThan != undefined && !semverPattern.test(value.lessThan)) {
                        errors.push({
                            path: path+'.lessThan',
                            property: 'format',
                            message: 'Enter a valid semver version'
                        });
                    }
                    if(value.lessThanOrEqual != undefined && !semverPattern.test(value.lessThanOrEqual)) {
                        errors.push({
                            path: path+'.lessThanOrEqual',
                            property: 'format',
                            message: 'Enter a valid semver version'
                        });
                    }
                    if(Array.isArray(value.changes)) {
                        for(var i = 0; i < value.changes.length; i++) {
                            if(value.changes[i] && value.changes[i].at != undefined && !semverPattern.test(value.changes[i].at)) {
                                errors.push({
                                    path: path+'.changes.'+i+'.at',
                                    property: 'format',
                                    message: 'Enter a valid semver version'
                                });
                            }
                        }
                    }
                }
            }
            if(schema.id == "xtag") {
                if(value && schema.items && schema.items.examples) {
                    for(i = 0; i < value.length; i++) {
                        if(value[i] && !schema.items.examples.includes(value[i]) && !value[i].match("^x_.*$")) {
                            errors.push({
                                path: path,
                                property: 'format',
                                message: 'Select from the suggested tags or enter custom tags starting with x_'
                            });
                            break;
                        }
                    }
                }
            }
            if(schema.id == "description") { // check for bad descriptions
                if(value && value[0] 
                    && value[0].value
                    && value[0].value.match(/\[(PROBLEMTYPE|COMPONENT|VENDOR|PRODUCT|VERSION|PLATFORMS|ATTACKER|IMPACT|VECTOR)\]/)) {
                    errors.push({
                        path: getDescriptionListEditorPath(path, value, 0),
                        property: 'format',
                        message: 'Replace the placeholders in the template.'
                    });
                };
            }
            if (schema.id == "datePublic") {
                if(value && (new Date(value) > new Date())) {
                    //TODO. this should be a warning, not error.
                    /*errors.push({
                        path: path,
                        property: 'format',
                        message: 'Date is in the future!'
                    });*/
                }
            }
            if (path == "root.containers.adp") {
                if (value && Array.isArray(value)) {
                    var seenOrgIds = {};
                    for (var i = 0; i < value.length; i++) {
                        var orgId = value[i]
                            && value[i].providerMetadata
                            && value[i].providerMetadata.orgId;
                        if (!orgId) {
                            continue;
                        }
                        if (seenOrgIds[orgId] != undefined) {
                            errors.push({
                                path: path+'.' + i,
                                property: 'format',
                                message: 'An extra ADP containers from the same organization. Keep one.'
                            });
                        } else {
                            seenOrgIds[orgId] = i;
                        }
                    }
                }
            }
            return errors;
        }
    ],
    /*errorFilter: function(errors) {
        if(errors && errors.length > 0) {
            var out = [];
            var oneIndex = {
                'PUBLISHED': 0,
                'RESERVED':1,
                'REJECTED':2
            }
            var state = oneIndex[docEditor.getValue().cveMetadata.state];
            for(i=0; i< errors.length; i++) {
                if(errors[i].path.indexOf("root.oneOf["+state+"]") == 0) {
                    errors[i].path = errors[i].path.substr(14);
                }
                out.push(errors[i]);
            }
            errors = out;
        }
        return errors;
    },*/
    router: router
}
